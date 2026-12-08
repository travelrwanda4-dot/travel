import nodemailer from "nodemailer";
import { type EnquiryRecord } from "./seed-data";
import { repository } from "./repository";
import {
  DEFAULT_LOCALE,
  type Locale,
  getDictionary,
  getServiceLabelBySlug,
} from "./i18n";

function escapeHtml(input: string | null | undefined): string {
  if (!input) return "";
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getErrorMessage(err: unknown, fallback: string): string {
  return err instanceof Error && err.message ? err.message : fallback;
}

export async function sendEnquiryNotifications(
  enquiry: EnquiryRecord,
  locale: Locale = DEFAULT_LOCALE
) {
  const host = process.env.SMTP_HOST || "smtp.gmail.com";
  const port = parseInt(process.env.SMTP_PORT || "465", 10);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_APP_PASSWORD;
  const settings = await repository.getSettings().catch(() => null);
  const staffEmail =
    settings?.contactEmail?.trim() ||
    process.env.STAFF_NOTIFICATION_EMAIL?.trim() ||
    "info@travelrwanda.rw";

  const dict = getDictionary(locale);
  const e = dict.emails;
  const serviceLabel = escapeHtml(
    getServiceLabelBySlug(enquiry.serviceType, dict)
  );
  const preferredChannelLabel = escapeHtml(
    dict.contact.form.replyMethods[enquiry.preferredContactMethod] ||
      enquiry.preferredContactMethod.toUpperCase()
  );

  // Check if SMTP is configured
  if (!user || !pass) {
    console.warn(
      `[Email Service] SMTP credentials not configured. Skipping email dispatch for enquiry ${enquiry.referenceCode}.`
    );
    await repository.addNotificationLog({
      enquiryId: enquiry.id,
      recipientType: "staff",
      recipientEmail: staffEmail,
      status: "unconfigured",
      errorMessage:
        "SMTP_USER or SMTP_APP_PASSWORD is not set in environment variables.",
      attemptCount: 1,
      lastAttemptAt: new Date().toISOString(),
    });
    return { success: false, reason: "unconfigured" as const };
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: {
      user,
      pass,
    },
  });

  const safeRef = escapeHtml(enquiry.referenceCode);
  const safeName = escapeHtml(enquiry.customerName);
  const safeEmail = escapeHtml(enquiry.customerEmail);
  const safePhone = escapeHtml(enquiry.customerPhone);
  const safePickupLocation = escapeHtml(enquiry.pickupLocation);
  const safePickupDate = escapeHtml(enquiry.pickupDate);
  const safePickupTime = escapeHtml(enquiry.pickupTime);
  const safeReturnDate = escapeHtml(enquiry.returnDate);
  const safeReturnTime = escapeHtml(enquiry.returnTime || dict.common.notApplicable);
  const safeTravellerName = escapeHtml(
    enquiry.travellerName || dict.common.notApplicable
  );
  const safeTravellerPhone = escapeHtml(
    enquiry.travellerPhone || dict.common.notApplicable
  );
  const safeNotes = escapeHtml(enquiry.customerNotes);

  // 1. Staff Notification Email
  try {
    const staffSubject = `${e.staffSubjectPrefix}${enquiry.referenceCode} - ${getServiceLabelBySlug(enquiry.serviceType, dict)}`;
    const staffHtml = `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; color: #171D19; line-height: 1.5;">
        <div style="background-color: #0B3D2E; padding: 20px; color: #F7F6F2;">
          <h2 style="margin: 0; font-size: 20px;">${escapeHtml(e.staffNewEnquiryHeader)}</h2>
          <p style="margin: 5px 0 0; color: #BCA77B; font-size: 14px;">${escapeHtml(e.staffReferenceLabel)} <strong>${safeRef}</strong></p>
        </div>
        <div style="padding: 20px; background-color: #F7F6F2; border: 1px solid #E8DECC;">
          <h3 style="margin-top: 0; color: #0B3D2E;">${escapeHtml(e.customerDetailsHeading)}</h3>
          <p><strong>${escapeHtml(e.nameLabel)}</strong> ${safeName}</p>
          <p><strong>${escapeHtml(e.emailLabel)}</strong> ${safeEmail}</p>
          <p><strong>${escapeHtml(e.phoneWhatsappLabel)}</strong> ${safePhone}</p>
          <p><strong>${escapeHtml(e.preferredContactLabel)}</strong> ${preferredChannelLabel}</p>
          ${
            enquiry.bookingForSomeoneElse
              ? `<div style="background: #FFF; padding: 10px; border-left: 3px solid #BCA77B; margin: 10px 0;">
                  <strong>${escapeHtml(e.bookingForOtherTitle)}</strong><br/>
                  ${escapeHtml(e.travellerLabel)} ${safeTravellerName}<br/>
                  ${escapeHtml(e.contactLabel)} ${safeTravellerPhone}
                </div>`
              : ""
          }
          <h3 style="color: #0B3D2E;">${escapeHtml(e.journeySummaryHeading)}</h3>
          <p><strong>${escapeHtml(e.serviceLabel)}</strong> ${serviceLabel}</p>
          <p><strong>${escapeHtml(e.pickupLocationLabel)}</strong> ${safePickupLocation}</p>
          <p><strong>${escapeHtml(e.pickupDateTimeLabel)}</strong> ${safePickupDate} ${escapeHtml(e.atWord)} ${safePickupTime}${escapeHtml(e.kigaliLocalTimeSuffix)}</p>
          ${enquiry.returnDate ? `<p><strong>${escapeHtml(e.returnDateTimeLabel)}</strong> ${safeReturnDate} ${escapeHtml(e.atWord)} ${safeReturnTime}</p>` : ""}
          <p><strong>${escapeHtml(e.passengerCountLabel)}</strong> ${enquiry.passengerCount}</p>
          ${
            enquiry.customerNotes
              ? `<p><strong>${escapeHtml(e.customerNotesLabel)}</strong><br/><span style="white-space: pre-wrap;">${safeNotes}</span></p>`
              : ""
          }
        </div>
        <p style="font-size: 12px; color: #777; margin-top: 15px;">
          ${escapeHtml(e.staffFooterNote)}
        </p>
      </div>
    `;

    await transporter.sendMail({
      from: `"${dict.common.brandName}" <${user}>`,
      to: staffEmail,
      subject: staffSubject,
      html: staffHtml,
    });

    await repository.addNotificationLog({
      enquiryId: enquiry.id,
      recipientType: "staff",
      recipientEmail: staffEmail,
      status: "sent",
      attemptCount: 1,
      lastAttemptAt: new Date().toISOString(),
    });
  } catch (err: unknown) {
    console.error("[Email Service] Failed to send staff notification:", err);
    await repository.addNotificationLog({
      enquiryId: enquiry.id,
      recipientType: "staff",
      recipientEmail: staffEmail,
      status: "failed",
      errorMessage: getErrorMessage(err, "Failed to send email via SMTP"),
      attemptCount: 1,
      lastAttemptAt: new Date().toISOString(),
    });
  }

  // 2. Customer Acknowledgment Email
  try {
    const custSubject = `${e.custSubjectPrefix}${enquiry.referenceCode}]`;
    const custHtml = `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; color: #171D19; line-height: 1.6;">
        <div style="background-color: #0B3D2E; padding: 24px; color: #F7F6F2; text-align: center;">
          <h1 style="margin: 0; font-size: 22px; font-weight: 600;">${escapeHtml(dict.common.brandName)}</h1>
          <p style="margin: 4px 0 0; color: #BCA77B; font-size: 13px; letter-spacing: 1px;">${escapeHtml(e.custSubheader)}</p>
        </div>
        <div style="padding: 24px; background-color: #F7F6F2; border: 1px solid #E8DECC;">
          <h2 style="margin-top: 0; color: #0B3D2E; font-size: 18px;">${escapeHtml(e.custHeadline)}</h2>
          <p>${escapeHtml(e.custDear)}${safeName},</p>
          <p>${escapeHtml(e.custReceivedPrefix)}<strong>${safeRef}</strong>.</p>
          <p style="background: #EFECE6; padding: 12px; border-left: 3px solid #0B3D2E;">
            <strong>${escapeHtml(e.custImportantPrefix)}</strong>${escapeHtml(e.custImportantBody1)}<strong>${preferredChannelLabel}</strong>${escapeHtml(e.custImportantBody2)}
          </p>
          <h3 style="color: #0B3D2E; font-size: 15px; margin-top: 20px;">${escapeHtml(e.custSummaryHeading)}</h3>
          <ul style="padding-left: 20px; font-size: 14px;">
            <li><strong>${escapeHtml(e.serviceLabel)}</strong> ${serviceLabel}</li>
            <li><strong>${escapeHtml(e.custPickupLabel)}</strong> ${safePickupLocation}${escapeHtml(e.custOnWord)}${safePickupDate} (${safePickupTime}${escapeHtml(e.kigaliLocalTimeSuffix)})</li>
            <li><strong>${escapeHtml(e.custPassengersLabel)}</strong> ${enquiry.passengerCount}</li>
          </ul>
          <p style="font-size: 14px;">${escapeHtml(e.custQuestions)}</p>
          <p style="font-size: 14px; margin-bottom: 0;">
            ${escapeHtml(e.custPhoneLabel)} <strong>+250 784 129 579</strong> / <strong>+250 781 782 882</strong><br/>
            ${escapeHtml(e.custLocationLabel)}
          </p>
        </div>
      </div>
    `;

    await transporter.sendMail({
      from: `"${dict.common.brandName}" <${user}>`,
      to: enquiry.customerEmail,
      subject: custSubject,
      html: custHtml,
    });

    await repository.addNotificationLog({
      enquiryId: enquiry.id,
      recipientType: "customer",
      recipientEmail: enquiry.customerEmail,
      status: "sent",
      attemptCount: 1,
      lastAttemptAt: new Date().toISOString(),
    });
  } catch (err: unknown) {
    console.error(
      "[Email Service] Failed to send customer acknowledgment:",
      err
    );
    await repository.addNotificationLog({
      enquiryId: enquiry.id,
      recipientType: "customer",
      recipientEmail: enquiry.customerEmail,
      status: "failed",
      errorMessage: getErrorMessage(
        err,
        "Failed to send acknowledgment email"
      ),
      attemptCount: 1,
      lastAttemptAt: new Date().toISOString(),
    });
  }

  return { success: true as const };
}
