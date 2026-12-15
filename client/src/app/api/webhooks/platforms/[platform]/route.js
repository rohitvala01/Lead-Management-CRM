import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Integration from "@/models/Integration";
import Lead from "@/models/Lead";
import Activity from "@/models/Activity";
import { ensureDefaultSettings } from "@/lib/seed";
import { pickRoundRobinAssignee } from "@/lib/roundRobin";
import { generateNextLeadCode } from "@/lib/leadCode";
import { createNotifications, getActiveAdminIds } from "@/lib/notify";

const PLATFORM_DEFAULT_SOURCES = {
  meta: "Meta Ads",
  "google-ads": "Google Ads",
  linkedin: "LinkedIn",
  whatsapp: "WhatsApp",
  website: "Website",
  zapier: "Zapier",
  indiamart: "IndiaMART",
  custom: "Webhook",
};

function extractFieldDataMap(fieldData = []) {
  const map = {};
  if (!Array.isArray(fieldData)) return map;
  for (const item of fieldData) {
    const key = (item.name || item.column_id || item.key || "").toLowerCase();
    const val = Array.isArray(item.values)
      ? item.values[0]
      : item.string_value ?? item.value ?? "";
    if (key && val !== undefined && val !== null) {
      map[key] = String(val);
    }
  }
  return map;
}

async function normalizePlatformPayload(platform, body, integration) {
  let name = body.name || body.full_name || body.fullName || "";
  let email = body.email || body.email_address || "";
  let phone = body.phone || body.phone_number || body.mobile || "";
  let company = body.company || body.organization || body.company_name || "";
  let jobTitle = body.jobTitle || body.job_title || "";
  let notes = body.notesSummary || body.notes || body.message || "";
  const extraFields = { ...(body.customFields || {}) };

  if (platform === "meta") {
    const entryVal = body.entry?.[0]?.changes?.[0]?.value;
    let fieldSource = body.field_data || entryVal?.field_data;
    let graphMeta = {};

    // If Meta sent a leadgen_id without field_data and Page Access Token is saved, fetch lead + campaign details
    if (
      !fieldSource &&
      entryVal?.leadgen_id &&
      integration?.config?.pageAccessToken
    ) {
      const token = integration.config.pageAccessToken;
      const leadIdEnc = encodeURIComponent(entryVal.leadgen_id);
      const tokenEnc = encodeURIComponent(token);
      try {
        let graphRes = await fetch(
          `https://graph.facebook.com/v21.0/${leadIdEnc}?fields=field_data,campaign_id,campaign_name,adset_id,adset_name,ad_id,ad_name,form_id,platform&access_token=${tokenEnc}`
        );
        if (!graphRes.ok) {
          // Fallback without campaign/adset fields if token lacks ads_read
          graphRes = await fetch(
            `https://graph.facebook.com/v21.0/${leadIdEnc}?fields=field_data,ad_id,form_id,platform&access_token=${tokenEnc}`
          );
        }
        if (!graphRes.ok) {
          graphRes = await fetch(
            `https://graph.facebook.com/v21.0/${leadIdEnc}?access_token=${tokenEnc}`
          );
        }
        if (graphRes.ok) {
          const graphData = await graphRes.json();
          fieldSource = graphData.field_data;
          graphMeta = graphData;
        }
      } catch {
        // Fallback to metadata if Graph API is unreachable
      }
    }

    // If campaign_name wasn't returned on the leadgen node, try looking up via ad_id
    const adId = graphMeta.ad_id || entryVal?.ad_id;
    if (
      !graphMeta.campaign_name &&
      adId &&
      integration?.config?.pageAccessToken
    ) {
      try {
        const adRes = await fetch(
          `https://graph.facebook.com/v21.0/${encodeURIComponent(
            adId
          )}?fields=name,campaign{id,name},adset{id,name}&access_token=${encodeURIComponent(
            integration.config.pageAccessToken
          )}`
        );
        if (adRes.ok) {
          const adData = await adRes.json();
          if (adData?.name && !graphMeta.ad_name) graphMeta.ad_name = adData.name;
          if (adData?.campaign?.id && !graphMeta.campaign_id)
            graphMeta.campaign_id = adData.campaign.id;
          if (adData?.campaign?.name)
            graphMeta.campaign_name = adData.campaign.name;
          if (adData?.adset?.name && !graphMeta.adset_name)
            graphMeta.adset_name = adData.adset.name;
        }
      } catch {
        // Ignore ad/campaign lookup failure
      }
    }

    const formId = entryVal?.form_id || graphMeta.form_id;
    if (formId && integration?.config?.pageAccessToken) {
      try {
        const formRes = await fetch(
          `https://graph.facebook.com/v21.0/${encodeURIComponent(
            formId
          )}?fields=name&access_token=${encodeURIComponent(
            integration.config.pageAccessToken
          )}`
        );
        if (formRes.ok) {
          const formData = await formRes.json();
          if (formData?.name) extraFields.metaFormName = formData.name;
        }
      } catch {
        // Ignore form name lookup failure
      }
    }

    const mapped = extractFieldDataMap(fieldSource);
    name =
      name ||
      mapped.full_name ||
      [mapped.first_name, mapped.last_name].filter(Boolean).join(" ") ||
      (entryVal?.leadgen_id ? `Meta Lead ${entryVal.leadgen_id}` : "");
    email = email || mapped.email || "";
    phone = phone || mapped.phone_number || mapped.phone || "";
    company = company || mapped.company_name || "";
    jobTitle = jobTitle || mapped.job_title || "";
    if (formId) extraFields.metaFormId = formId;
    if (entryVal?.page_id) extraFields.metaPageId = entryVal.page_id;
    if (entryVal?.leadgen_id) extraFields.leadgenId = entryVal.leadgen_id;
    if (adId) extraFields.metaAdId = adId;
    if (graphMeta.campaign_id || entryVal?.campaign_id)
      extraFields.metaCampaignId = graphMeta.campaign_id || entryVal.campaign_id;
    if (graphMeta.campaign_name || entryVal?.campaign_name)
      extraFields.metaCampaignName =
        graphMeta.campaign_name || entryVal.campaign_name;
    if (graphMeta.adset_name) extraFields.metaAdSetName = graphMeta.adset_name;
    if (graphMeta.ad_name) extraFields.metaAdName = graphMeta.ad_name;
    if (graphMeta.platform) extraFields.metaPlatform = graphMeta.platform;
  } else if (platform === "google-ads") {
    const mapped = extractFieldDataMap(body.user_column_data);
    name =
      name ||
      mapped.full_name ||
      [mapped.first_name, mapped.last_name].filter(Boolean).join(" ") ||
      "";
    email = email || mapped.email || mapped.work_email || "";
    phone = phone || mapped.phone_number || mapped.work_phone || "";
    company = company || mapped.company_name || "";
    jobTitle = jobTitle || mapped.job_title || "";
    if (body.campaign_id) extraFields.googleCampaignId = String(body.campaign_id);
    if (body.form_id) extraFields.googleFormId = String(body.form_id);
  } else if (platform === "linkedin") {
    const answers = body.formResponse?.answers || body.answers || [];
    const mapped = {};
    if (Array.isArray(answers)) {
      for (const ans of answers) {
        const k = (ans.questionId || ans.name || "").toLowerCase();
        const v = ans.answerDetails?.textQuestionAnswer?.answer || ans.value || "";
        if (k && v) mapped[k] = String(v);
      }
    }
    name =
      name ||
      mapped.fullname ||
      mapped.full_name ||
      [mapped.firstname || mapped.first_name, mapped.lastname || mapped.last_name]
        .filter(Boolean)
        .join(" ") ||
      "";
    email = email || mapped.email || mapped.emailaddress || "";
    phone = phone || mapped.phonenumber || mapped.phone || "";
    company = company || mapped.company || mapped.companyname || "";
    jobTitle = jobTitle || mapped.title || mapped.jobtitle || "";
  } else if (platform === "whatsapp") {
    const value = body.entry?.[0]?.changes?.[0]?.value;
    const contact = value?.contacts?.[0];
    const msg = value?.messages?.[0];
    name =
      name ||
      contact?.profile?.name ||
      (msg?.from ? `WhatsApp ${msg.from}` : "");
    phone = phone || msg?.from || contact?.wa_id || "";
    notes = notes || msg?.text?.body || msg?.button?.text || "";
  } else if (platform === "indiamart") {
    const data = body.RESPONSE || body;
    name = name || data.SENDER_NAME || data.buyer_name || "";
    email = email || data.SENDER_EMAIL || data.buyer_email || "";
    phone = phone || data.SENDER_MOBILE || data.buyer_mobile || "";
    company = company || data.SENDER_COMPANY || data.company_name || "";
    notes =
      notes ||
      data.QUERY_MESSAGE ||
      data.SUBJECT ||
      data.QUERY_PRODUCT_NAME ||
      "";
  }

  return {
    name: String(name || "").trim(),
    email: String(email || "").trim(),
    phone: String(phone || "").trim(),
    company: String(company || "").trim(),
    jobTitle: String(jobTitle || "").trim(),
    notesSummary: String(notes || "").trim(),
    customFields: extraFields,
  };
}

export async function GET(request, { params }) {
  const { platform } = await params;
  const { searchParams } = new URL(request.url);
  const mode = searchParams.get("hub.mode");
  const verifyToken = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  if (mode === "subscribe" && challenge) {
    await connectDB();
    const matchedIntegration = verifyToken
      ? await Integration.findOne({ platform, verifyToken }).lean()
      : null;

    if (!matchedIntegration) {
      const anyIntegration = await Integration.findOne({ platform }).lean();
      if (anyIntegration?.verifyToken && verifyToken) {
        return NextResponse.json(
          { error: "Verify token mismatch" },
          { status: 403 }
        );
      }
    }

    return new NextResponse(challenge, {
      status: 200,
      headers: { "Content-Type": "text/plain" },
    });
  }

  if (challenge) {
    return new NextResponse(challenge, { status: 200 });
  }

  return NextResponse.json({
    ok: true,
    platform,
    message: `ZOKEP ${platform} webhook endpoint ready`,
  });
}

export async function POST(request, { params }) {
  try {
    const { platform } = await params;
    const { searchParams } = new URL(request.url);

    const headerKey = request.headers.get("x-api-key");
    const authHeader = request.headers.get("authorization");
    const bearerKey = authHeader?.startsWith("Bearer ")
      ? authHeader.slice(7).trim()
      : null;
    const queryKey = searchParams.get("apiKey");
    const body = await request.json();

    const providedKey = (
      headerKey ||
      bearerKey ||
      queryKey ||
      body.apiKey ||
      body.google_key ||
      ""
    ).trim();

    await connectDB();

    let integration = null;
    if (providedKey) {
      integration = await Integration.findOne({
        $or: [{ apiKey: providedKey }, { "config.webhookKey": providedKey }],
      });
    } else {
      // Allow native Meta / WhatsApp webhook callbacks matched by platform & page/phone ID
      const entryVal = body.entry?.[0]?.changes?.[0]?.value;
      if (platform === "meta" && entryVal?.page_id) {
        integration = await Integration.findOne({
          platform: "meta",
          "config.pageId": String(entryVal.page_id),
        });
      } else if (platform === "whatsapp" && entryVal?.metadata?.phone_number_id) {
        integration = await Integration.findOne({
          platform: "whatsapp",
          "config.phoneNumberId": String(entryVal.metadata.phone_number_id),
        });
      }
    }

    if (!integration) {
      return NextResponse.json(
        {
          error:
            "Unauthorized webhook request. Provide x-api-key header, ?apiKey=, or configure matching platform credentials.",
        },
        { status: 401 }
      );
    }

    if (!integration.isActive) {
      return NextResponse.json(
        { error: "This integration is currently paused" },
        { status: 403 }
      );
    }

    const parsed = await normalizePlatformPayload(platform, body, integration);
    if (!parsed.name) {
      return NextResponse.json(
        { error: "Lead name could not be extracted from payload" },
        { status: 400 }
      );
    }

    const wsId = integration.workspaceId || null;
    const settings = await ensureDefaultSettings(wsId);
    let assigneeId = null;
    if (
      Array.isArray(integration.assignedUsers) &&
      integration.assignedUsers.length > 0
    ) {
      assigneeId = await pickRoundRobinAssignee(wsId, integration.assignedUsers);
    } else if (integration.assignedTo) {
      assigneeId = integration.assignedTo;
    } else if (settings.autoAssignRoundRobin) {
      assigneeId = await pickRoundRobinAssignee(wsId);
    }

    const leadCode = await generateNextLeadCode(wsId);
    const leadSource =
      body.source?.trim() ||
      integration.source ||
      PLATFORM_DEFAULT_SOURCES[platform] ||
      "Website";

    const lead = await Lead.create({
      leadCode,
      name: parsed.name,
      email: parsed.email,
      phone: parsed.phone,
      company: parsed.company,
      jobTitle: parsed.jobTitle,
      status:
        integration.defaultStatus || settings.statuses?.[0]?.id || "new",
      source: leadSource,
      priority: ["low", "medium", "high", "urgent"].includes(body.priority)
        ? body.priority
        : "medium",
      assignedTo: assigneeId,
      workspaceId: wsId,
      customFields: parsed.customFields,
      notesSummary: parsed.notesSummary,
    });

    await Activity.create({
      lead: lead._id,
      workspaceId: wsId,
      type: "created",
      content: `Lead captured via ${integration.name} (${lead.source})`,
    });

    integration.leadsCount = (integration.leadsCount || 0) + 1;
    integration.lastLeadAt = new Date();
    integration.isConnected = true;
    await integration.save();

    const adminIds = await getActiveAdminIds(wsId);
    await createNotifications({
      recipientIds: [...adminIds, assigneeId].filter(Boolean),
      leadId: lead._id,
      workspaceId: wsId,
      type: "new_lead",
      title: `New Lead via ${integration.name}`,
      message: `"${lead.name}" arrived from ${lead.source}`,
    });

    return NextResponse.json(
      {
        success: true,
        leadId: lead._id.toString(),
        leadCode: lead.leadCode,
        platform,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Platform webhook ingestion error:", error);
    return NextResponse.json(
      { error: "Failed to ingest platform lead" },
      { status: 500 }
    );
  }
}
