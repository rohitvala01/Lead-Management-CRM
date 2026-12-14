import * as webpush from "web-push";
import mongoose from "mongoose";
import { connectDB } from "./db";
import PushSubscription from "@/models/PushSubscription";

let cachedKeys = null;

async function ensureVapidKeys() {
  if (cachedKeys) return cachedKeys;

  const envPub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const envPriv = process.env.VAPID_PRIVATE_KEY;
  if (envPub && envPriv) {
    cachedKeys = { publicKey: envPub, privateKey: envPriv };
    return cachedKeys;
  }

  await connectDB();
  const col = mongoose.connection.collection("system_configs");
  const existing = await col.findOne({ _id: "vapid_keys" });
  if (existing?.publicKey && existing?.privateKey) {
    cachedKeys = {
      publicKey: existing.publicKey,
      privateKey: existing.privateKey,
    };
    return cachedKeys;
  }

  const generated = webpush.generateVAPIDKeys();
  await col.updateOne(
    { _id: "vapid_keys" },
    {
      $setOnInsert: {
        publicKey: generated.publicKey,
        privateKey: generated.privateKey,
        createdAt: new Date(),
      },
    },
    { upsert: true }
  );
  const saved = await col.findOne({ _id: "vapid_keys" });
  cachedKeys = {
    publicKey: saved.publicKey,
    privateKey: saved.privateKey,
  };
  return cachedKeys;
}

export async function getVapidPublicKey() {
  const keys = await ensureVapidKeys();
  return keys.publicKey;
}

export async function sendWebPushToUsers(userIds = [], payload = {}) {
  const ids = Array.from(
    new Set((userIds || []).filter(Boolean).map((id) => id.toString()))
  );
  if (!ids.length) return;

  try {
    const keys = await ensureVapidKeys();
    const subject =
      process.env.VAPID_SUBJECT || "mailto:support@zokep.com";
    webpush.setVapidDetails(subject, keys.publicKey, keys.privateKey);

    await connectDB();
    const subs = await PushSubscription.find({
      user: { $in: ids },
    }).lean();

    if (!subs.length) return;

    const message = JSON.stringify({
      title: payload.title || "ZOKEP CRM Alert",
      body: payload.body || "You have a new update.",
      url: payload.url || "/dashboard",
      tag: payload.tag || "zokep-crm-alert",
    });

    await Promise.allSettled(
      subs.map(async (sub) => {
        try {
          await webpush.sendNotification(
            {
              endpoint: sub.endpoint,
              keys: sub.keys,
            },
            message,
            { TTL: 86400, urgency: "high" }
          );
        } catch (err) {
          if (err?.statusCode === 404 || err?.statusCode === 410) {
            await PushSubscription.deleteOne({ _id: sub._id }).catch(() => {});
          }
        }
      })
    );
  } catch (error) {
    console.error("Web push send error:", error);
  }
}
