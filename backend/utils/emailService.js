import nodemailer from "nodemailer";

const getMailer = () => {
    const host = process.env.MAIL_HOST;
    const port = Number(process.env.MAIL_PORT);
    const user = process.env.MAIL_USER;
    const password = process.env.MAIL_PASS;
    const from = process.env.MAIL_FROM || user;

    if (!host || !Number.isInteger(port) || port < 1 || port > 65535 || !user || !password || !from) {
        const error = new Error("Email delivery is not configured");
        error.code = "MAIL_NOT_CONFIGURED";
        throw error;
    }

    return {
        transporter: nodemailer.createTransport({
            host,
            port,
            secure: port === 465,
            auth: { user, pass: password }
        }),
        from
    };
};

const escapeHtml = (value) => String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const getAppointmentDate = (date) => {
    const dateValue = String(date || "");
    const dateParts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateValue);
    if (!dateParts) return dateValue || "Date unavailable";

    const parsedDate = new Date(Date.UTC(
        Number(dateParts[1]),
        Number(dateParts[2]) - 1,
        Number(dateParts[3])
    ));
    return new Intl.DateTimeFormat("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "UTC"
    }).format(parsedDate);
};

const getAppointmentAddress = (address) => {
    if (typeof address === "string") return address.trim() || "Not provided";
    if (Array.isArray(address)) return address.filter(Boolean).join(", ") || "Not provided";
    if (address && typeof address === "object") {
        return Object.values(address).filter(Boolean).join(", ") || "Not provided";
    }
    return "Not provided";
};

const sendRegistrationOtp = async (email, name, otp) => {
    const { transporter, from } = getMailer();
    const safeName = escapeHtml(name);
    const text = `Verify your email address\n\nHello ${name},\n\nVerify your email to finish signing up with HealthHub. Use this verification code:\n\n${otp}\n\nThe verification code is valid for 10 minutes. If you did not request this, you can ignore this email.\n`;
    const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Verify your email address</title>
  </head>
  <body style="margin:0;padding:0;background-color:#edf1f8;font-family:Arial,Helvetica,sans-serif;color:#1c2f59;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#edf1f8;">
      <tr>
        <td align="center" style="padding:24px 12px;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%;max-width:620px;">
            <tr>
              <td align="center" style="padding:22px 16px;background-color:#10369a;color:#ffffff;font-size:25px;font-weight:700;letter-spacing:0.3px;">
                HealthHub
              </td>
            </tr>
            <tr>
              <td align="center" style="padding:34px 20px 30px;background-color:#ffffff;">
                <h1 style="margin:0;color:#1c2f59;font-size:28px;line-height:1.3;font-weight:500;">Verify Your Email Address</h1>
              </td>
            </tr>
            <tr>
              <td style="height:4px;background-color:#4f86ee;font-size:0;line-height:0;">&nbsp;</td>
            </tr>
            <tr>
              <td align="center" style="padding:50px 28px 58px;background-color:#ffffff;">
                <p style="margin:0 0 34px;color:#596579;font-size:19px;line-height:1.55;">
                  Hello ${safeName}, verify your email to finish signing up with HealthHub. Use the following verification code:
                </p>
                <p style="margin:0 0 34px;color:#142d65;font-size:48px;line-height:1.2;font-weight:600;letter-spacing:8px;">
                  ${otp}
                </p>
                <p style="margin:0;color:#596579;font-size:18px;line-height:1.5;">
                  The verification code is valid for 10 minutes.
                </p>
              </td>
            </tr>
            <tr>
              <td align="center" style="padding:24px 24px 12px;color:#687487;font-size:15px;line-height:1.6;">
                If you did not request this code, you can safely ignore this email.
              </td>
            </tr>
            <tr>
              <td align="center" style="padding:0 24px 26px;color:#687487;font-size:14px;line-height:1.6;">
                HealthHub Account Verification
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

    try {
        await transporter.sendMail({
            from,
            to: email,
            subject: "Verify your email address",
            text,
            html
        });
    } catch (cause) {
        const error = new Error("Unable to deliver registration email", { cause });
        error.code = "MAIL_DELIVERY_FAILED";
        throw error;
    }
};

const sendAppointmentConfirmation = async ({ email, name, appointment }) => {
    const { transporter, from } = getMailer();
    const frontendBaseUrl = new URL(process.env.FRONTEND_URL || "http://localhost:5173");
    if (!["http:", "https:"].includes(frontendBaseUrl.protocol)) {
        throw new Error("FRONTEND_URL must use HTTP or HTTPS");
    }

    const appointmentUrl = new URL("/My-Appointment", frontendBaseUrl.origin).toString();
    const doctorsUrl = new URL("/doctors", frontendBaseUrl.origin).toString();
    const patientName = name || appointment.userData?.name || "there";
    const doctorName = appointment.docData?.name || "your doctor";
    const speciality = appointment.docData?.speciality || "Consultation";
    const appointmentDate = getAppointmentDate(appointment.slotDate);
    const appointmentTime = appointment.slotTime || "Time unavailable";
    const appointmentAddress = getAppointmentAddress(appointment.docData?.address);
    const currency = String(process.env.CURRENCY || "INR").toUpperCase();
    const amount = new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency,
        maximumFractionDigits: 2
    }).format(Number(appointment.amount));
    const paymentReference = appointment.razorpayPaymentId || "Confirmed";

    const text = `Appointment payment confirmed\n\nHello ${patientName},\n\nYour appointment with ${doctorName} has been confirmed and paid successfully.\n\nSpeciality: ${speciality}\nDate: ${appointmentDate}\nTime: ${appointmentTime}\nFee paid: ${amount}\nPayment reference: ${paymentReference}\nAddress: ${appointmentAddress}\n\nView your appointments: ${appointmentUrl}\nFind another doctor: ${doctorsUrl}\n\nThank you for choosing HealthHub.`;
    const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Appointment payment confirmed</title>
  </head>
  <body style="margin:0;padding:0;background-color:#edf1f8;font-family:Arial,Helvetica,sans-serif;color:#1c2f59;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#edf1f8;">
      <tr>
        <td align="center" style="padding:24px 12px;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%;max-width:620px;">
            <tr>
              <td align="center" style="padding:22px 16px;background-color:#10369a;color:#ffffff;font-size:25px;font-weight:700;letter-spacing:0.3px;">
                HealthHub
              </td>
            </tr>
            <tr>
              <td align="center" style="padding:32px 20px 28px;background-color:#ffffff;">
                <p style="display:inline-block;margin:0 0 16px;padding:8px 14px;border-radius:20px;background-color:#e8f7ef;color:#16804a;font-size:13px;font-weight:700;">
                  PAYMENT SUCCESSFUL
                </p>
                <h1 style="margin:0;color:#1c2f59;font-size:27px;line-height:1.3;font-weight:600;">Your appointment is confirmed</h1>
              </td>
            </tr>
            <tr>
              <td style="height:4px;background-color:#4f86ee;font-size:0;line-height:0;">&nbsp;</td>
            </tr>
            <tr>
              <td style="padding:28px 24px 12px;background-color:#ffffff;color:#596579;font-size:16px;line-height:1.6;">
                Hello ${escapeHtml(patientName)}, your payment was received and your appointment is booked. Here are the details:
              </td>
            </tr>
            <tr>
              <td style="padding:8px 24px 26px;background-color:#ffffff;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border:1px solid #e3e8f0;border-radius:8px;">
                  <tr>
                    <td style="padding:14px 16px;border-bottom:1px solid #e3e8f0;color:#788397;font-size:13px;">Doctor</td>
                    <td align="right" style="padding:14px 16px;border-bottom:1px solid #e3e8f0;color:#1c2f59;font-size:14px;font-weight:600;">${escapeHtml(doctorName)}</td>
                  </tr>
                  <tr>
                    <td style="padding:14px 16px;border-bottom:1px solid #e3e8f0;color:#788397;font-size:13px;">Speciality</td>
                    <td align="right" style="padding:14px 16px;border-bottom:1px solid #e3e8f0;color:#1c2f59;font-size:14px;">${escapeHtml(speciality)}</td>
                  </tr>
                  <tr>
                    <td style="padding:14px 16px;border-bottom:1px solid #e3e8f0;color:#788397;font-size:13px;">Date and time</td>
                    <td align="right" style="padding:14px 16px;border-bottom:1px solid #e3e8f0;color:#1c2f59;font-size:14px;font-weight:600;">${escapeHtml(appointmentDate)}<br>${escapeHtml(appointmentTime)}</td>
                  </tr>
                  <tr>
                    <td style="padding:14px 16px;border-bottom:1px solid #e3e8f0;color:#788397;font-size:13px;">Amount paid</td>
                    <td align="right" style="padding:14px 16px;border-bottom:1px solid #e3e8f0;color:#1c2f59;font-size:14px;font-weight:700;">${escapeHtml(amount)}</td>
                  </tr>
                  <tr>
                    <td style="padding:14px 16px;border-bottom:1px solid #e3e8f0;color:#788397;font-size:13px;">Payment reference</td>
                    <td align="right" style="padding:14px 16px;border-bottom:1px solid #e3e8f0;color:#1c2f59;font-size:12px;word-break:break-all;">${escapeHtml(paymentReference)}</td>
                  </tr>
                  <tr>
                    <td style="padding:14px 16px;color:#788397;font-size:13px;">Address</td>
                    <td align="right" style="padding:14px 16px;color:#1c2f59;font-size:14px;">${escapeHtml(appointmentAddress)}</td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td align="center" style="padding:8px 24px 16px;background-color:#ffffff;">
                <a href="${escapeHtml(appointmentUrl)}" style="display:inline-block;padding:13px 24px;border-radius:5px;background-color:#155eef;color:#ffffff;font-size:15px;font-weight:700;text-decoration:none;">
                  View My Appointments
                </a>
              </td>
            </tr>
            <tr>
              <td align="center" style="padding:0 24px 28px;background-color:#ffffff;color:#687487;font-size:14px;line-height:1.6;">
                Need another consultation? <a href="${escapeHtml(doctorsUrl)}" style="color:#155eef;text-decoration:underline;">Browse doctors</a>
              </td>
            </tr>
            <tr>
              <td align="center" style="padding:22px 24px;color:#687487;font-size:13px;line-height:1.6;">
                Thank you for choosing HealthHub. Please keep this email for your records.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

    try {
        await transporter.sendMail({
            from,
            to: email,
            subject: "Appointment payment confirmed - HealthHub",
            text,
            html
        });
    } catch (cause) {
        const error = new Error("Unable to deliver appointment confirmation email", { cause });
        error.code = "MAIL_DELIVERY_FAILED";
        throw error;
    }
};

export { sendRegistrationOtp, sendAppointmentConfirmation };
