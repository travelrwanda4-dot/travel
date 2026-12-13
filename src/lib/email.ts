import nodemailer from "nodemailer";
import { isContactMessageEnquiry, type EnquiryRecord } from "./seed-data";
import { repository } from "./repository";
import {
  DEFAULT_LOCALE,
  type Locale,
  getDictionary,
  getServiceLabelBySlug,
} from "./i18n";

export interface RenderedEmailBundle {
  kind: "booking" | "contact";
  staffFromName: string;
  customerFromName: string;
  staffSubject: string;
  staffHtml: string;
  staffText: string;
  customerSubject: string;
  customerHtml: string;
  customerText: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function escapeHtml(input: string | null | undefined): string {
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

/**
 * Resolves a deduplicated list of owner notification email addresses.
 * STAFF_NOTIFICATION_EMAIL is always prioritized and never shadowed by settings.contactEmail.
 */
export function resolveOwnerNotificationEmails(
  settingsContactEmail?: string | null
): string[] {
  const candidates: string[] = [];

  const envStaffRaw = process.env.STAFF_NOTIFICATION_EMAIL || "";
  for (const part of envStaffRaw.split(/[;,]/)) {
    const trimmed = part.trim();
    if (EMAIL_PATTERN.test(trimmed)) {
      candidates.push(trimmed);
    }
  }

  const settingsTrimmed = settingsContactEmail?.trim() || "";
  if (EMAIL_PATTERN.test(settingsTrimmed)) {
    candidates.push(settingsTrimmed);
  }

  if (candidates.length === 0) {
    const smtpUser = process.env.SMTP_USER?.trim() || "";
    if (EMAIL_PATTERN.test(smtpUser)) {
      candidates.push(smtpUser);
    }
  }

  if (candidates.length === 0) {
    candidates.push("info@travelrwanda.rw");
  }

  const seen = new Set<string>();
  const unique: string[] = [];
  for (const addr of candidates) {
    const lower = addr.toLowerCase();
    if (!seen.has(lower)) {
      seen.add(lower);
      unique.push(addr);
    }
  }
  return unique;
}

function extractContactMessageBody(enquiry: EnquiryRecord): string {
  const rawMessage =
    typeof enquiry.serviceSpecificData?.message === "string"
      ? enquiry.serviceSpecificData.message.trim()
      : "";
  if (rawMessage) return rawMessage;

  const notes = (enquiry.customerNotes || "").trim();
  if (!notes) return "";
  return notes.replace(/^\[Webform Message[^\]]*\]\s*\n?/i, "").trim();
}

function formatContactTopic(
  enquiry: EnquiryRecord,
  dict: ReturnType<typeof getDictionary>
): string {
  const rawTopic =
    typeof enquiry.serviceSpecificData?.topic === "string" &&
    enquiry.serviceSpecificData.topic.trim()
      ? enquiry.serviceSpecificData.topic.trim()
      : enquiry.serviceType;
  const matchedOption = dict.contact.form.serviceOptions.find(
    (opt) => opt.value === rawTopic
  );
  if (matchedOption) return matchedOption.label;
  return rawTopic;
}

function resolvePreferredVehicleDisplay(
  enquiry: EnquiryRecord,
  dict: ReturnType<typeof getDictionary>
): string {
  if (enquiry.assignedVehicleName) return enquiry.assignedVehicleName;
  const prefName = enquiry.serviceSpecificData?.preferredVehicleName;
  if (typeof prefName === "string" && prefName.trim()) {
    return prefName.trim();
  }
  const prefSlug = enquiry.serviceSpecificData?.preferredVehicleSlug;
  if (typeof prefSlug === "string" && prefSlug.trim()) {
    return prefSlug
      .trim()
      .replace(/-/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase());
  }
  return dict.booking.wizard.bestMatchedVehicle;
}

/**
 * Pure email content builder separating Bookings vs. Contact Messages cleanly.
 */
export function buildEnquiryEmails(
  enquiry: EnquiryRecord,
  locale: Locale = DEFAULT_LOCALE
): RenderedEmailBundle {
  const dict = getDictionary(locale);
  const em = dict.emails;
  const w = dict.booking.wizard;
  const fr = locale === "fr";
  const isContact = isContactMessageEnquiry(enquiry);

  const safeRef = escapeHtml(enquiry.referenceCode);
  const safeName = escapeHtml(enquiry.customerName);
  const safeEmail = escapeHtml(enquiry.customerEmail);
  const safePhone = escapeHtml(enquiry.customerPhone);
  const cleanPhoneDigits = enquiry.customerPhone.replace(/[^0-9]/g, "");
  const whatsappLink = cleanPhoneDigits
    ? `https://wa.me/${cleanPhoneDigits}`
    : "";
  const preferredChannelRaw =
    dict.contact.form.replyMethods[enquiry.preferredContactMethod] ||
    enquiry.preferredContactMethod.toUpperCase();
  const safePreferredChannel = escapeHtml(preferredChannelRaw);

  if (isContact) {
    const topicLabel = formatContactTopic(enquiry, dict);
    const safeTopic = escapeHtml(topicLabel);
    const messageBody = extractContactMessageBody(enquiry);
    const safeMessageHtml = escapeHtml(messageBody).replace(/\r?\n/g, "<br/>");

    const staffSubject = `${em.contactSubjectTag} ${enquiry.referenceCode} · ${topicLabel} (${enquiry.customerName})`;
    const customerSubject = `${em.contactCustomerSubjectPrefix}${enquiry.referenceCode}]`;

    const staffHtml = `
      <div style="background-color:#F1F5F9;padding:24px 12px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0F172A;">
        <div style="max-width:600px;margin:0 auto;background:#FFFFFF;border-radius:16px;overflow:hidden;border:1px solid #E2E8F0;box-shadow:0 4px 16px rgba(15,23,42,0.06);">
          <div style="background-color:#065F46;padding:22px 24px;color:#FFFFFF;">
            <div style="display:inline-block;background-color:#D1FAE5;color:#065F46;font-size:11px;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;padding:4px 10px;border-radius:999px;margin-bottom:10px;">
              ${escapeHtml(fr ? "MESSAGE DE CONTACT" : "CONTACT MESSAGE")}
            </div>
            <h1 style="margin:0;font-size:20px;font-weight:800;color:#FFFFFF;">${escapeHtml(em.contactStaffHeader)}</h1>
            <p style="margin:6px 0 0;font-size:13px;color:#A7F3D0;font-family:monospace;">${escapeHtml(em.staffReferenceLabel)} <strong>${safeRef}</strong></p>
          </div>

          <div style="padding:24px;">
            <table style="width:100%;border-collapse:collapse;font-size:14px;margin-bottom:18px;">
              <tr>
                <td style="padding:7px 0;color:#64748B;width:155px;font-weight:600;">${escapeHtml(em.nameLabel)}</td>
                <td style="padding:7px 0;color:#0F172A;font-weight:700;">${safeName}</td>
              </tr>
              <tr>
                <td style="padding:7px 0;color:#64748B;font-weight:600;">${escapeHtml(em.emailLabel)}</td>
                <td style="padding:7px 0;"><a href="mailto:${safeEmail}" style="color:#0F284E;text-decoration:none;font-weight:600;">${safeEmail}</a></td>
              </tr>
              <tr>
                <td style="padding:7px 0;color:#64748B;font-weight:600;">${escapeHtml(em.phoneWhatsappLabel)}</td>
                <td style="padding:7px 0;font-family:monospace;font-weight:700;color:#0F172A;">${safePhone}</td>
              </tr>
              <tr>
                <td style="padding:7px 0;color:#64748B;font-weight:600;">${escapeHtml(em.preferredContactLabel)}</td>
                <td style="padding:7px 0;"><span style="display:inline-block;background:#ECFDF5;color:#065F46;border:1px solid #A7F3D0;border-radius:6px;padding:2px 8px;font-size:12px;font-weight:700;">${safePreferredChannel}</span></td>
              </tr>
              <tr>
                <td style="padding:7px 0;color:#64748B;font-weight:600;">${escapeHtml(em.contactTopicLabel)}</td>
                <td style="padding:7px 0;color:#0F172A;font-weight:700;">${safeTopic}</td>
              </tr>
            </table>

            <div style="background:#F8FAFC;border:1px solid #E2E8F0;border-left:4px solid #10B981;border-radius:10px;padding:16px;">
              <div style="font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:0.08em;color:#065F46;margin-bottom:8px;">
                ${escapeHtml(em.contactMessageLabel)}
              </div>
              <div style="font-size:14px;line-height:1.6;color:#1E293B;">
                ${safeMessageHtml}
              </div>
            </div>

            <div style="margin-top:20px;">
              ${
                whatsappLink
                  ? `<a href="${whatsappLink}" style="display:inline-block;background-color:#10B981;color:#FFFFFF;text-decoration:none;font-weight:700;font-size:13px;padding:10px 16px;border-radius:10px;margin-right:8px;">WhatsApp Reply</a>`
                  : ""
              }
              <a href="mailto:${safeEmail}?subject=${encodeURIComponent(`Re: ${enquiry.referenceCode} - ${topicLabel}`)}" style="display:inline-block;background-color:#0F284E;color:#FFFFFF;text-decoration:none;font-weight:700;font-size:13px;padding:10px 16px;border-radius:10px;">
                ${escapeHtml(fr ? "Répondre par e-mail" : "Reply by Email")}
              </a>
            </div>
          </div>

          <div style="background:#F8FAFC;padding:14px 24px;border-top:1px solid #E2E8F0;font-size:12px;color:#64748B;">
            ${escapeHtml(em.staffFooterNote)}
          </div>
        </div>
      </div>
    `;

    const staffText = [
      `${em.contactSubjectTag} ${enquiry.referenceCode}`,
      `${em.contactStaffHeader}`,
      `---`,
      `${em.nameLabel} ${enquiry.customerName}`,
      `${em.emailLabel} ${enquiry.customerEmail}`,
      `${em.phoneWhatsappLabel} ${enquiry.customerPhone}`,
      `${em.preferredContactLabel} ${preferredChannelRaw}`,
      `${em.contactTopicLabel} ${topicLabel}`,
      ``,
      `${em.contactMessageLabel}`,
      messageBody,
    ].join("\n");

    const customerHtml = `
      <div style="background-color:#F1F5F9;padding:24px 12px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0F172A;">
        <div style="max-width:600px;margin:0 auto;background:#FFFFFF;border-radius:16px;overflow:hidden;border:1px solid #E2E8F0;">
          <div style="background-color:#065F46;padding:24px;text-align:center;color:#FFFFFF;">
            <h1 style="margin:0;font-size:21px;font-weight:800;">${escapeHtml(dict.common.brandName)}</h1>
            <p style="margin:6px 0 0;color:#A7F3D0;font-size:12px;letter-spacing:1.2px;text-transform:uppercase;">${escapeHtml(eOrTopicBadge(fr))}</p>
          </div>
          <div style="padding:24px;line-height:1.6;font-size:14px;">
            <h2 style="margin-top:0;color:#065F46;font-size:18px;">${escapeHtml(em.contactCustomerHeadline)}</h2>
            <p>${escapeHtml(em.custDear)}${safeName},</p>
            <p>${escapeHtml(em.contactCustomerBodyPrefix)}<strong style="font-family:monospace;">${safeRef}</strong>.</p>
            <div style="background:#F8FAFC;border:1px solid #E2E8F0;border-left:4px solid #10B981;border-radius:10px;padding:14px;margin:16px 0;">
              <p style="margin:0 0 6px;"><strong>${escapeHtml(em.contactTopicLabel)}</strong> ${safeTopic}</p>
              <p style="margin:0 0 6px;"><strong>${escapeHtml(em.preferredContactLabel)}</strong> ${safePreferredChannel}</p>
              <p style="margin:8px 0 0;color:#334155;"><strong>${escapeHtml(em.contactMessageLabel)}</strong><br/>${safeMessageHtml}</p>
            </div>
            <p style="margin-bottom:6px;">${escapeHtml(em.custQuestions)}</p>
            <p style="margin:0;font-size:13px;color:#475569;">
              ${escapeHtml(em.custPhoneLabel)} <strong>+250 784 129 579</strong> / <strong>+250 781 782 882</strong><br/>
              ${escapeHtml(em.custLocationLabel)}
            </p>
          </div>
        </div>
      </div>
    `;

    const customerText = [
      `${dict.common.brandName}`,
      em.contactCustomerHeadline,
      ``,
      `${em.custDear}${enquiry.customerName},`,
      `${em.contactCustomerBodyPrefix}${enquiry.referenceCode}.`,
      `${em.contactTopicLabel} ${topicLabel}`,
      `${em.preferredContactLabel} ${preferredChannelRaw}`,
      ``,
      `${em.contactMessageLabel}`,
      messageBody,
      ``,
      `${em.custPhoneLabel} +250 784 129 579 / +250 781 782 882`,
    ].join("\n");

    return {
      kind: "contact",
      staffFromName: `${dict.common.brandName} Messages`,
      customerFromName: dict.common.brandName,
      staffSubject,
      staffHtml,
      staffText,
      customerSubject,
      customerHtml,
      customerText,
    };
  }

  // BOOKING EMAIL TEMPLATE
  const serviceLabel = getServiceLabelBySlug(enquiry.serviceType, dict);
  const safeServiceLabel = escapeHtml(serviceLabel);
  const isApartment = enquiry.serviceType === "apartments";

  const rawVehicleCount = enquiry.serviceSpecificData?.vehicleCount;
  const vehicleCount =
    typeof rawVehicleCount === "number" && Number.isFinite(rawVehicleCount) && rawVehicleCount >= 1
      ? Math.round(rawVehicleCount)
      : isApartment
        ? null
        : 1;
  const vehicleCountText =
    vehicleCount !== null
      ? `${vehicleCount} ${vehicleCount === 1 ? w.carSingular : w.carPlural}`
      : null;

  const rawDriverOption = enquiry.serviceSpecificData?.driverOption;
  const driverOptionText = isApartment
    ? null
    : rawDriverOption === "self-drive"
      ? em.selfDriveValue
      : em.withDriverValue;

  const preferredVehicleDisplay = resolvePreferredVehicleDisplay(enquiry, dict);
  const safeVehicleDisplay = escapeHtml(preferredVehicleDisplay);

  const safePickupLocation = escapeHtml(enquiry.pickupLocation);
  const safeDropoffLocation = escapeHtml(enquiry.dropoffLocation);
  const safePickupDate = escapeHtml(enquiry.pickupDate);
  const safePickupTime = escapeHtml(enquiry.pickupTime);
  const safeReturnDate = escapeHtml(enquiry.returnDate);
  const safeReturnTime = escapeHtml(
    enquiry.returnTime || dict.common.notApplicable
  );
  const safeFlight =
    typeof enquiry.serviceSpecificData?.flightNumber === "string" &&
    enquiry.serviceSpecificData.flightNumber.trim()
      ? escapeHtml(enquiry.serviceSpecificData.flightNumber.trim())
      : "";
  const safeNotes = escapeHtml(enquiry.customerNotes);
  const safeTravellerName = escapeHtml(
    enquiry.travellerName || dict.common.notApplicable
  );
  const safeTravellerPhone = escapeHtml(
    enquiry.travellerPhone || dict.common.notApplicable
  );

  const staffSubject = `${em.bookingSubjectTag} ${enquiry.referenceCode} · ${serviceLabel} (${enquiry.customerName})`;
  const custSubject = `${em.custSubjectPrefix}${enquiry.referenceCode}]`;

  const hasValidCustomerEmail =
    EMAIL_PATTERN.test(enquiry.customerEmail) &&
    enquiry.customerEmail !== "walkin@travelrwanda.rw";

  const staffHtml = `
    <div style="background-color:#F1F5F9;padding:24px 12px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0F172A;">
      <div style="max-width:620px;margin:0 auto;background:#FFFFFF;border-radius:16px;overflow:hidden;border:1px solid #CBD5E1;box-shadow:0 4px 16px rgba(15,40,78,0.08);">
        <div style="background-color:#0F284E;padding:22px 24px;color:#FFFFFF;border-bottom:4px solid #FACC15;">
          <div style="display:inline-block;background-color:#FACC15;color:#0F284E;font-size:11px;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;padding:4px 10px;border-radius:999px;margin-bottom:10px;">
            ${escapeHtml(fr ? "NOUVELLE RÉSERVATION" : "NEW BOOKING REQUEST")}
          </div>
          <h1 style="margin:0;font-size:20px;font-weight:800;color:#FFFFFF;">${escapeHtml(em.staffNewEnquiryHeader)}</h1>
          <p style="margin:6px 0 0;color:#E2E8F0;font-size:13px;font-family:monospace;">${escapeHtml(em.staffReferenceLabel)} <strong style="color:#FACC15;">${safeRef}</strong></p>
        </div>

        <div style="padding:24px;">
          ${
            !isApartment
              ? `<table style="width:100%;border-collapse:separate;border-spacing:8px;margin:0 -8px 18px;">
                  <tr>
                    <td style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:10px;padding:12px;width:50%;vertical-align:top;">
                      <div style="font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:0.08em;color:#64748B;">${escapeHtml(em.driverOptionLabel)}</div>
                      <div style="margin-top:4px;font-size:14px;font-weight:800;color:${rawDriverOption === "self-drive" ? "#B45309" : "#065F46"};">${escapeHtml(driverOptionText || "")}</div>
                    </td>
                    <td style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:10px;padding:12px;width:50%;vertical-align:top;">
                      <div style="font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:0.08em;color:#64748B;">${escapeHtml(em.vehicleCountLabel)}</div>
                      <div style="margin-top:4px;font-size:14px;font-weight:800;color:#0F284E;">${escapeHtml(vehicleCountText || "1")}</div>
                    </td>
                  </tr>
                </table>`
              : ""
          }

          <h3 style="margin:0 0 10px;color:#0F284E;font-size:14px;text-transform:uppercase;letter-spacing:0.06em;">${escapeHtml(em.journeySummaryHeading)}</h3>
          <table style="width:100%;border-collapse:collapse;font-size:14px;margin-bottom:20px;">
            <tr>
              <td style="padding:7px 0;color:#64748B;width:180px;font-weight:600;border-bottom:1px solid #F1F5F9;">${escapeHtml(em.serviceLabel)}</td>
              <td style="padding:7px 0;color:#0F172A;font-weight:700;border-bottom:1px solid #F1F5F9;">${safeServiceLabel}</td>
            </tr>
            <tr>
              <td style="padding:7px 0;color:#64748B;font-weight:600;border-bottom:1px solid #F1F5F9;">${escapeHtml(em.vehicleLabel)}</td>
              <td style="padding:7px 0;color:#0F284E;font-weight:700;border-bottom:1px solid #F1F5F9;">${safeVehicleDisplay}</td>
            </tr>
            <tr>
              <td style="padding:7px 0;color:#64748B;font-weight:600;border-bottom:1px solid #F1F5F9;">${escapeHtml(em.pickupLocationLabel)}</td>
              <td style="padding:7px 0;color:#0F172A;font-weight:700;border-bottom:1px solid #F1F5F9;">${safePickupLocation}</td>
            </tr>
            ${
              enquiry.dropoffLocation
                ? `<tr>
                    <td style="padding:7px 0;color:#64748B;font-weight:600;border-bottom:1px solid #F1F5F9;">${escapeHtml(em.dropoffLocationLabel)}</td>
                    <td style="padding:7px 0;color:#0F172A;font-weight:600;border-bottom:1px solid #F1F5F9;">${safeDropoffLocation}</td>
                  </tr>`
                : ""
            }
            <tr>
              <td style="padding:7px 0;color:#64748B;font-weight:600;border-bottom:1px solid #F1F5F9;">${escapeHtml(em.pickupDateTimeLabel)}</td>
              <td style="padding:7px 0;color:#0F284E;font-weight:700;font-family:monospace;border-bottom:1px solid #F1F5F9;">${safePickupDate} ${escapeHtml(em.atWord)} ${safePickupTime}${escapeHtml(em.kigaliLocalTimeSuffix)}</td>
            </tr>
            ${
              enquiry.returnDate
                ? `<tr>
                    <td style="padding:7px 0;color:#64748B;font-weight:600;border-bottom:1px solid #F1F5F9;">${escapeHtml(em.returnDateTimeLabel)}</td>
                    <td style="padding:7px 0;color:#0F172A;font-family:monospace;border-bottom:1px solid #F1F5F9;">${safeReturnDate} ${escapeHtml(em.atWord)} ${safeReturnTime}</td>
                  </tr>`
                : ""
            }
            <tr>
              <td style="padding:7px 0;color:#64748B;font-weight:600;border-bottom:1px solid #F1F5F9;">${escapeHtml(em.passengerCountLabel)}</td>
              <td style="padding:7px 0;color:#0F172A;font-weight:700;border-bottom:1px solid #F1F5F9;">${enquiry.passengerCount}</td>
            </tr>
            ${
              safeFlight
                ? `<tr>
                    <td style="padding:7px 0;color:#64748B;font-weight:600;border-bottom:1px solid #F1F5F9;">${escapeHtml(em.flightNumberLabel)}</td>
                    <td style="padding:7px 0;color:#0369A1;font-family:monospace;font-weight:700;border-bottom:1px solid #F1F5F9;">${safeFlight}</td>
                  </tr>`
                : ""
            }
          </table>

          ${
            enquiry.customerNotes
              ? `<div style="background:#FFFBEB;border:1px solid #FDE68A;border-left:4px solid #F59E0B;border-radius:10px;padding:12px 14px;margin-bottom:20px;">
                  <div style="font-size:11px;font-weight:800;text-transform:uppercase;color:#92400E;margin-bottom:4px;">${escapeHtml(em.customerNotesLabel)}</div>
                  <div style="font-size:13px;color:#451A03;white-space:pre-wrap;">${safeNotes}</div>
                </div>`
              : ""
          }

          <h3 style="margin:0 0 10px;color:#0F284E;font-size:14px;text-transform:uppercase;letter-spacing:0.06em;">${escapeHtml(em.customerDetailsHeading)}</h3>
          <table style="width:100%;border-collapse:collapse;font-size:14px;">
            <tr>
              <td style="padding:6px 0;color:#64748B;width:180px;font-weight:600;">${escapeHtml(em.nameLabel)}</td>
              <td style="padding:6px 0;color:#0F172A;font-weight:700;">${safeName}</td>
            </tr>
            <tr>
              <td style="padding:6px 0;color:#64748B;font-weight:600;">${escapeHtml(em.phoneWhatsappLabel)}</td>
              <td style="padding:6px 0;font-family:monospace;font-weight:700;color:#0F172A;">${safePhone}</td>
            </tr>
            <tr>
              <td style="padding:6px 0;color:#64748B;font-weight:600;">${escapeHtml(em.emailLabel)}</td>
              <td style="padding:6px 0;color:#0F172A;">${safeEmail}</td>
            </tr>
            <tr>
              <td style="padding:6px 0;color:#64748B;font-weight:600;">${escapeHtml(em.preferredContactLabel)}</td>
              <td style="padding:6px 0;"><span style="display:inline-block;background:#EFF6FF;color:#0F284E;border:1px solid #BFDBFE;border-radius:6px;padding:2px 8px;font-size:12px;font-weight:700;">${safePreferredChannel}</span></td>
            </tr>
          </table>

          ${
            enquiry.bookingForSomeoneElse
              ? `<div style="background:#F8FAFC;border:1px solid #E2E8F0;border-left:3px solid #FACC15;padding:10px 14px;margin-top:12px;border-radius:8px;font-size:13px;">
                  <strong>${escapeHtml(em.bookingForOtherTitle)}</strong><br/>
                  ${escapeHtml(em.travellerLabel)} ${safeTravellerName}<br/>
                  ${escapeHtml(em.contactLabel)} ${safeTravellerPhone}
                </div>`
              : ""
          }

          <div style="margin-top:20px;">
            ${
              whatsappLink
                ? `<a href="${whatsappLink}" style="display:inline-block;background-color:#10B981;color:#FFFFFF;text-decoration:none;font-weight:700;font-size:13px;padding:10px 16px;border-radius:10px;margin-right:8px;">WhatsApp Client</a>`
                : ""
            }
            ${
              hasValidCustomerEmail
                ? `<a href="mailto:${safeEmail}?subject=${encodeURIComponent(`Travel Rwanda [${enquiry.referenceCode}]`)}" style="display:inline-block;background-color:#0F284E;color:#FFFFFF;text-decoration:none;font-weight:700;font-size:13px;padding:10px 16px;border-radius:10px;">${escapeHtml(fr ? "Répondre par e-mail" : "Reply by Email")}</a>`
                : ""
            }
          </div>
        </div>

        <div style="background:#F8FAFC;padding:14px 24px;border-top:1px solid #E2E8F0;font-size:12px;color:#64748B;">
          ${escapeHtml(em.staffFooterNote)}
        </div>
      </div>
    </div>
  `;

  const staffText = [
    `${em.bookingSubjectTag} ${enquiry.referenceCode}`,
    `${em.staffNewEnquiryHeader}`,
    `---`,
    `${em.serviceLabel} ${serviceLabel}`,
    `${em.vehicleLabel} ${preferredVehicleDisplay}`,
    ...(vehicleCountText ? [`${em.vehicleCountLabel} ${vehicleCountText}`] : []),
    ...(driverOptionText ? [`${em.driverOptionLabel} ${driverOptionText}`] : []),
    `${em.pickupLocationLabel} ${enquiry.pickupLocation}`,
    ...(enquiry.dropoffLocation
      ? [`${em.dropoffLocationLabel} ${enquiry.dropoffLocation}`]
      : []),
    `${em.pickupDateTimeLabel} ${enquiry.pickupDate} ${em.atWord} ${enquiry.pickupTime}${em.kigaliLocalTimeSuffix}`,
    ...(enquiry.returnDate
      ? [`${em.returnDateTimeLabel} ${enquiry.returnDate} ${em.atWord} ${enquiry.returnTime || dict.common.notApplicable}`]
      : []),
    `${em.passengerCountLabel} ${enquiry.passengerCount}`,
    ...(safeFlight ? [`${em.flightNumberLabel} ${enquiry.serviceSpecificData?.flightNumber}`] : []),
    ...(enquiry.customerNotes ? [`${em.customerNotesLabel} ${enquiry.customerNotes}`] : []),
    ``,
    `${em.customerDetailsHeading}:`,
    `${em.nameLabel} ${enquiry.customerName}`,
    `${em.phoneWhatsappLabel} ${enquiry.customerPhone}`,
    `${em.emailLabel} ${enquiry.customerEmail}`,
    `${em.preferredContactLabel} ${preferredChannelRaw}`,
  ].join("\n");

  const customerHtml = `
    <div style="background-color:#F1F5F9;padding:24px 12px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0F172A;">
      <div style="max-width:600px;margin:0 auto;background:#FFFFFF;border-radius:16px;overflow:hidden;border:1px solid #E2E8F0;">
        <div style="background-color:#0F284E;padding:24px;text-align:center;color:#FFFFFF;border-bottom:4px solid #FACC15;">
          <h1 style="margin:0;font-size:22px;font-weight:800;">${escapeHtml(dict.common.brandName)}</h1>
          <p style="margin:6px 0 0;color:#FACC15;font-size:12px;letter-spacing:1.2px;">${escapeHtml(em.custSubheader)}</p>
        </div>
        <div style="padding:24px;line-height:1.6;font-size:14px;">
          <h2 style="margin-top:0;color:#0F284E;font-size:18px;">${escapeHtml(em.custHeadline)}</h2>
          <p>${escapeHtml(em.custDear)}${safeName},</p>
          <p>${escapeHtml(em.custReceivedPrefix)}<strong style="font-family:monospace;">${safeRef}</strong>.</p>
          <div style="background:#F8FAFC;padding:12px 14px;border-left:4px solid #0F284E;border-radius:8px;margin:14px 0;">
            <strong>${escapeHtml(em.custImportantPrefix)}</strong>${escapeHtml(em.custImportantBody1)}<strong>${safePreferredChannel}</strong>${escapeHtml(em.custImportantBody2)}
          </div>
          <h3 style="color:#0F284E;font-size:15px;margin-top:20px;margin-bottom:8px;">${escapeHtml(em.custSummaryHeading)}</h3>
          <ul style="padding-left:20px;font-size:14px;margin-top:0;">
            <li><strong>${escapeHtml(em.serviceLabel)}</strong> ${safeServiceLabel}</li>
            <li><strong>${escapeHtml(em.vehicleLabel)}</strong> ${safeVehicleDisplay}</li>
            ${vehicleCountText ? `<li><strong>${escapeHtml(em.vehicleCountLabel)}</strong> ${escapeHtml(vehicleCountText)}</li>` : ""}
            ${driverOptionText ? `<li><strong>${escapeHtml(em.driverOptionLabel)}</strong> ${escapeHtml(driverOptionText)}</li>` : ""}
            <li><strong>${escapeHtml(em.custPickupLabel)}</strong> ${safePickupLocation}${escapeHtml(em.custOnWord)}${safePickupDate} (${safePickupTime}${escapeHtml(em.kigaliLocalTimeSuffix)})</li>
            ${enquiry.dropoffLocation ? `<li><strong>${escapeHtml(em.dropoffLocationLabel)}</strong> ${safeDropoffLocation}</li>` : ""}
            <li><strong>${escapeHtml(em.custPassengersLabel)}</strong> ${enquiry.passengerCount}</li>
          </ul>
          <p style="font-size:14px;">${escapeHtml(em.custQuestions)}</p>
          <p style="font-size:13px;margin-bottom:0;color:#475569;">
            ${escapeHtml(em.custPhoneLabel)} <strong>+250 784 129 579</strong> / <strong>+250 781 782 882</strong><br/>
            ${escapeHtml(em.custLocationLabel)}
          </p>
        </div>
      </div>
    </div>
  `;

  const customerText = [
    `${dict.common.brandName}`,
    em.custHeadline,
    ``,
    `${em.custDear}${enquiry.customerName},`,
    `${em.custReceivedPrefix}${enquiry.referenceCode}.`,
    ``,
    `${em.custSummaryHeading}`,
    `- ${em.serviceLabel} ${serviceLabel}`,
    `- ${em.vehicleLabel} ${preferredVehicleDisplay}`,
    ...(vehicleCountText ? [`- ${em.vehicleCountLabel} ${vehicleCountText}`] : []),
    ...(driverOptionText ? [`- ${em.driverOptionLabel} ${driverOptionText}`] : []),
    `- ${em.custPickupLabel} ${enquiry.pickupLocation}${em.custOnWord}${enquiry.pickupDate} (${enquiry.pickupTime})`,
    `- ${em.custPassengersLabel} ${enquiry.passengerCount}`,
    ``,
    `${em.custPhoneLabel} +250 784 129 579 / +250 781 782 882`,
  ].join("\n");

  return {
    kind: "booking",
    staffFromName: `${dict.common.brandName} Bookings`,
    customerFromName: dict.common.brandName,
    staffSubject,
    staffHtml,
    staffText,
    customerSubject: custSubject,
    customerHtml,
    customerText,
  };
}

function eOrTopicBadge(fr: boolean): string {
  return fr ? "ACCUSÉ DE RÉCEPTION MESSAGE" : "MESSAGE CONFIRMATION";
}

export async function sendEnquiryNotifications(
  enquiry: EnquiryRecord,
  locale: Locale = DEFAULT_LOCALE,
  options?: { skipCustomerEmail?: boolean }
) {
  const host = process.env.SMTP_HOST?.trim();
  const port = parseInt(process.env.SMTP_PORT || "465", 10);
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_APP_PASSWORD?.trim();
  const settings = await repository.getSettings().catch(() => null);
  const ownerEmails = resolveOwnerNotificationEmails(settings?.contactEmail);
  const primaryOwnerEmail = ownerEmails[0];
  const staffRecipients = ownerEmails.join(", ");

  // Check if SMTP is configured
  if (!host || !user || !pass) {
    console.warn(
      `[Email Service] SMTP credentials not configured. Skipping email dispatch for enquiry ${enquiry.referenceCode}.`
    );
    await repository.addNotificationLog({
      enquiryId: enquiry.id,
      recipientType: "staff",
      recipientEmail: staffRecipients,
      status: "unconfigured",
      errorMessage:
        "SMTP_HOST, SMTP_USER, or SMTP_APP_PASSWORD is not set in environment variables.",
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

  const bundle = buildEnquiryEmails(enquiry, locale);
  const hasValidCustomerEmail =
    EMAIL_PATTERN.test(enquiry.customerEmail) &&
    enquiry.customerEmail !== "walkin@travelrwanda.rw";

  // 1. Owner / Staff Notification Email
  try {
    await transporter.sendMail({
      from: `"${bundle.staffFromName}" <${user}>`,
      to: staffRecipients,
      ...(hasValidCustomerEmail ? { replyTo: enquiry.customerEmail } : {}),
      subject: bundle.staffSubject,
      html: bundle.staffHtml,
      text: bundle.staffText,
    });

    await repository.addNotificationLog({
      enquiryId: enquiry.id,
      recipientType: "staff",
      recipientEmail: staffRecipients,
      status: "sent",
      attemptCount: 1,
      lastAttemptAt: new Date().toISOString(),
    });
  } catch (err: unknown) {
    console.error("[Email Service] Failed to send owner notification:", err);
    await repository.addNotificationLog({
      enquiryId: enquiry.id,
      recipientType: "staff",
      recipientEmail: staffRecipients,
      status: "failed",
      errorMessage: getErrorMessage(err, "Failed to send email via SMTP"),
      attemptCount: 1,
      lastAttemptAt: new Date().toISOString(),
    });
  }

  // 2. Customer Acknowledgment Email
  if (!options?.skipCustomerEmail && hasValidCustomerEmail) {
    try {
      await transporter.sendMail({
        from: `"${bundle.customerFromName}" <${user}>`,
        to: enquiry.customerEmail,
        replyTo: primaryOwnerEmail,
        subject: bundle.customerSubject,
        html: bundle.customerHtml,
        text: bundle.customerText,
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
  }

  return { success: true as const };
}
