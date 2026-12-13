import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { Injectable, Logger } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import type {
  BookingAcceptedEmailInput,
  BookingCreatedEmailInput,
  BookingRejectedEmailInput,
  BookingRescheduledEmailInput,
} from './booking-email.interface';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter: nodemailer.Transporter;
  private readonly from: string;
  /** Blue from the Gurokonekt logo. */
  private readonly brand = '#1800ad';
  private readonly bodyText =
    'font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:#3f3f46;';

  constructor() {
    this.from =
      process.env['SMTP_FROM'] ?? 'Gurokonekt <no-reply@gurokonekt.com>';

    if (!process.env['SMTP_USER'] || !process.env['SMTP_PASS']) {
      this.logger.warn(
        'SMTP_USER or SMTP_PASS is not set — emails will not be delivered',
      );
    }

    this.transporter = nodemailer.createTransport({
      host: process.env['SMTP_HOST'] ?? 'smtp.gmail.com',
      port: Number(process.env['SMTP_PORT'] ?? 587),
      secure: false,
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 30_000,
      auth: {
        user: process.env['SMTP_USER'],
        pass: process.env['SMTP_PASS'],
      },
    });
  }

  private escapeHtml(text: string): string {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /** Lets long URLs wrap at punctuation instead of leaving one character alone. */
  private breakLongText(text: string): string {
    return this.escapeHtml(text).replace(/([/?=&-])/g, '$1<wbr>');
  }

  private paragraph(html: string, margin = '0 0 16px'): string {
    return `<p style="margin:${margin};${this.bodyText}">${html}</p>`;
  }

  private detailRow(label: string, valueHtml: string, isLast = false): string {
    const border = isLast ? '' : 'border-bottom:1px solid #e4e4e7;';
    const cell = `padding:14px 16px;${border}font-family:Arial,Helvetica,sans-serif;`;
    return `
      <tr>
        <td style="${cell}font-size:13px;color:#71717a;width:120px;">${this.escapeHtml(label)}</td>
        <td style="${cell}font-size:14px;color:#18181b;">${valueHtml}</td>
      </tr>`;
  }

  private statusBadge(label: string, background: string, color: string): string {
    return `<span style="display:inline-block;background:${background};color:${color};border-radius:999px;padding:4px 10px;font-family:Arial,Helvetica,sans-serif;font-size:12px;font-weight:700;">${this.escapeHtml(label)}</span>`;
  }

  private detailTable(rowsHtml: string): string {
    return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#fafafa;border:1px solid #e4e4e7;border-radius:10px;">${rowsHtml}</table>`;
  }

  private emailButton(href: string, label: string): string {
    const safeUrl = this.escapeHtml(href);
    return `
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:28px 0 0;">
        <tr>
          <td align="center" bgcolor="${this.brand}" style="background-color:${this.brand};border-radius:10px;">
            <a href="${safeUrl}" style="display:block;padding:16px 24px;font-family:Arial,Helvetica,sans-serif;font-size:15px;font-weight:700;line-height:20px;color:#ffffff;text-align:center;text-decoration:none;background-color:${this.brand};border:1px solid ${this.brand};border-radius:10px;">
              ${this.escapeHtml(label)}
            </a>
          </td>
        </tr>
      </table>
      <p style="margin:16px 0 0;padding:12px 14px;background-color:#f4f4f5;border-radius:8px;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.6;color:#71717a;">
        If the button does not open, copy this link:<br />
        <a href="${safeUrl}" style="color:${this.brand};text-decoration:underline;">${this.breakLongText(href)}</a>
      </p>`;
  }

  private logoFilePath(): string | null {
    const candidates = [
      join(__dirname, 'assets/logos/gurokonekt-logo.png'),
      join(__dirname, '../../assets/logos/gurokonekt-logo.png'),
    ];
    return candidates.find((candidate) => existsSync(candidate)) ?? null;
  }

  /** Greeting that sits to the right of the logo on the approval email. */
  private mentorHeading(firstName: string): string {
    return `
      <p style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:13px;font-weight:700;letter-spacing:0.06em;color:${this.brand};">Gurokonekt</p>
      <p style="margin:8px 0 0;font-family:Arial,Helvetica,sans-serif;font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:${this.brand};">Welcome to the team</p>
      <p style="margin:6px 0 0;font-family:Arial,Helvetica,sans-serif;font-size:22px;font-weight:700;line-height:1.3;color:#18181b;">Hi ${this.escapeHtml(firstName)},</p>
      <p style="margin:8px 0 0;${this.bodyText}">Congratulations! Your mentor application is approved. You can now log in and start accepting mentees.</p>`;
  }

  private defaultHeading(title: string): string {
    return `
      <p style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:13px;font-weight:700;letter-spacing:0.06em;color:${this.brand};">Gurokonekt</p>
      <p style="margin:6px 0 0;font-family:Arial,Helvetica,sans-serif;font-size:20px;font-weight:700;line-height:1.3;color:#18181b;">${this.escapeHtml(title)}</p>`;
  }

  /** Shared card used by admin alerts and mentor decision emails. */
  private cardEmail(headingHtml: string, contentHtml: string, showLogo: boolean): string {
    const logo = showLogo
      ? `<img src="cid:gurokonekt-logo" width="72" height="72" alt="Gurokonekt" style="display:block;border:0;outline:none;text-decoration:none;" />`
      : '';
    const header = showLogo
      ? `
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td width="72" valign="top" style="width:72px;">${logo}</td>
            <td valign="middle" style="padding-left:16px;">${headingHtml}</td>
          </tr>
        </table>`
      : headingHtml;
    return `
      <!DOCTYPE html>
      <html>
        <body style="margin:0;padding:0;background:#f4f4f5;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;padding:32px 16px;">
            <tr>
              <td align="center">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #e4e4e7;border-radius:12px;overflow:hidden;">
                  <tr>
                    <td bgcolor="#ffffff" style="background-color:#ffffff;padding:28px 28px 24px;border-bottom:1px solid #e4e4e7;">
                      ${header}
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:28px 32px 32px;">
                      ${contentHtml}
                    </td>
                  </tr>
                  <tr>
                    <td bgcolor="#fafafa" style="padding:16px 28px;border-top:1px solid #e4e4e7;">
                      <p style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:12px;color:#71717a;">The Gurokonekt Team</p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
          </body>
        </html>`;
  }

  private async deliverCard(
    to: string | string[],
    subject: string,
    title: string,
    contentHtml: string,
    headingHtml?: string,
  ): Promise<void> {
    const logoPath = this.logoFilePath();
    await this.transporter.sendMail({
      from: this.from,
      to,
      subject,
      html: this.cardEmail(headingHtml ?? this.defaultHeading(title), contentHtml, logoPath !== null),
      attachments: logoPath
        ? [{ filename: 'gurokonekt-logo.png', path: logoPath, cid: 'gurokonekt-logo' }]
        : [],
    });
  }

  async sendBookingCreatedEmail(
    input: BookingCreatedEmailInput,
  ): Promise<nodemailer.SentMessageInfo> {
    const requestedSchedule = new Intl.DateTimeFormat('en-US', {
      dateStyle: 'long',
      timeStyle: 'short',
      timeZone: input.timeZone,
    }).format(input.sessionDateTime);
    const duration = input.durationMinutes
      ? `<p><strong>Duration:</strong> ${input.durationMinutes} minutes</p>`
      : '';
    const details = input.bookingDetails
      ? `<p><strong>Booking details:</strong> ${this.escapeHtml(input.bookingDetails)}</p>`
      : '';

    return this.transporter.sendMail({
      from: this.from,
      to: input.to,
      subject: `New Booking Request from ${input.menteeName}`,
      html: `
        <p>Hi ${this.escapeHtml(input.mentorFirstName)},</p>
        <p>${this.escapeHtml(input.menteeName)} has requested a mentoring session with you.</p>
        <p><strong>Requested schedule:</strong> ${this.escapeHtml(requestedSchedule)}</p>
        ${duration}
        ${details}
        <p><strong>Current status:</strong> Pending</p>
        <p>
          <a href="${this.escapeHtml(input.reviewUrl)}">
            Review booking
          </a>
        </p>
        <p>— The Gurokonekt Team</p>
      `,
    });
  }

  async sendBookingAcceptedEmail(
    input: BookingAcceptedEmailInput,
  ): Promise<nodemailer.SentMessageInfo> {
    const confirmedSchedule = new Intl.DateTimeFormat('en-US', {
      dateStyle: 'long',
      timeStyle: 'short',
      timeZone: input.timeZone,
    }).format(input.sessionDateTime);
    const details = input.bookingDetails
      ? `<p><strong>Booking details:</strong> ${this.escapeHtml(input.bookingDetails)}</p>`
      : '';

    return this.transporter.sendMail({
      from: this.from,
      to: input.to,
      subject: 'Your Booking Request Was Accepted',
      html: `
        <p>Hi ${this.escapeHtml(input.menteeFirstName)},</p>
        <p>${this.escapeHtml(input.mentorName)} accepted your booking request.</p>
        <p><strong>Confirmed schedule:</strong> ${this.escapeHtml(confirmedSchedule)}</p>
        ${details}
        <p><strong>Current status:</strong> Accepted</p>
        <p><strong>Session link:</strong> <a href="${this.escapeHtml(input.sessionLink)}">Join session</a></p>
        <p><a href="${this.escapeHtml(input.reviewUrl)}">View booking</a></p>
        <p>— The Gurokonekt Team</p>
      `,
    });
  }

  async sendBookingRejectedEmail(
    input: BookingRejectedEmailInput,
  ): Promise<nodemailer.SentMessageInfo> {
    const requestedSchedule = new Intl.DateTimeFormat('en-US', {
      dateStyle: 'long',
      timeStyle: 'short',
      timeZone: input.timeZone,
    }).format(input.sessionDateTime);
    const details = input.bookingDetails
      ? `<p><strong>Booking details:</strong> ${this.escapeHtml(input.bookingDetails)}</p>`
      : '';
    const reason = input.declineReason
      ? `<p><strong>Reason:</strong> ${this.escapeHtml(input.declineReason)}</p>`
      : '';

    return this.transporter.sendMail({
      from: this.from,
      to: input.to,
      subject: 'Your Booking Request Was Declined',
      html: `
        <p>Hi ${this.escapeHtml(input.menteeFirstName)},</p>
        <p>${this.escapeHtml(input.mentorName)} declined your booking request.</p>
        <p><strong>Requested schedule:</strong> ${this.escapeHtml(requestedSchedule)}</p>
        ${details}
        ${reason}
        <p><strong>Current status:</strong> Declined</p>
        <p><a href="${this.escapeHtml(input.reviewUrl)}">View booking</a></p>
        <p>— The Gurokonekt Team</p>
      `,
    });
  }

  async sendBookingRescheduledEmail(
    input: BookingRescheduledEmailInput,
  ): Promise<nodemailer.SentMessageInfo> {
    const formatSchedule = (value: Date) =>
      new Intl.DateTimeFormat('en-US', {
        dateStyle: 'long',
        timeStyle: 'short',
        timeZone: input.timeZone,
      }).format(value);
    const previousSchedule = formatSchedule(input.previousSessionDateTime);
    const newSchedule = formatSchedule(input.newSessionDateTime);
    const details = input.bookingDetails
      ? `<p><strong>Booking details:</strong> ${this.escapeHtml(input.bookingDetails)}</p>`
      : '';
    const status =
      input.bookingStatus.charAt(0).toUpperCase() +
      input.bookingStatus.slice(1).toLowerCase();

    return this.transporter.sendMail({
      from: this.from,
      to: input.to,
      subject: 'Your Booking Schedule Changed',
      html: `
        <p>Hi ${this.escapeHtml(input.menteeFirstName)},</p>
        <p>${this.escapeHtml(input.mentorName)} changed your booking schedule.</p>
        <p><strong>Previous schedule:</strong> ${this.escapeHtml(previousSchedule)}</p>
        <p><strong>New schedule:</strong> ${this.escapeHtml(newSchedule)}</p>
        ${details}
        <p><strong>Current status:</strong> ${this.escapeHtml(status)}</p>
        <p><a href="${this.escapeHtml(input.reviewUrl)}">View booking</a></p>
        <p>— The Gurokonekt Team</p>
      `,
    });
  }

  async sendMentorApprovalEmail(
    to: string,
    firstName: string,
    loginUrl: string | null = null,
  ): Promise<void> {
    try {
      const content = [
        this.detailTable(
          this.detailRow('Status', this.statusBadge('Approved', '#dcfce7', '#166534'), true),
        ),
        loginUrl ? this.emailButton(loginUrl, 'Log in') : '',
      ].join('');

      await this.deliverCard(
        to,
        'Your Mentor Application Has Been Approved',
        'Your mentor application is approved',
        content,
        this.mentorHeading(firstName),
      );
    } catch (error: any) {
      this.logger.error(
        `Failed to send approval email to ${to}: ${error.message}`,
        error.stack,
      );
    }
  }

  async sendMentorRejectionEmail(
    to: string,
    firstName: string,
    reason: string,
  ): Promise<void> {
    try {
      await this.transporter.sendMail({
        from: this.from,
        to,
        subject: 'Update on Your Mentor Application',
        html: `
          <p>Hi ${this.escapeHtml(firstName)},</p>
          <p>Thank you for applying to become a mentor on Gurokonekt.</p>
          <p>After reviewing your application, we are unable to approve your account at this time.</p>
          <p><strong>Reason:</strong> ${this.escapeHtml(reason)}</p>
          <p>If you have questions, please contact our support team.</p>
          <p>— The Gurokonekt Team</p>
        `,
      });
    } catch (error: any) {
      this.logger.error(
        `Failed to send rejection email to ${to}: ${error.message}`,
        error.stack,
      );
    }
  }

  async sendMentorDeactivationEmail(
    to: string,
    firstName: string,
  ): Promise<void> {
    try {
      await this.transporter.sendMail({
        from: this.from,
        to,
        subject: 'Your Mentor Account Has Been Deactivated',
        html: `
          <p>Hi ${this.escapeHtml(firstName)},</p>
          <p>Your mentor account on Gurokonekt has been deactivated by an administrator.</p>
          <p>If you believe this is a mistake, please contact our support team.</p>
          <p>— The Gurokonekt Team</p>
        `,
      });
    } catch (error: any) {
      this.logger.error(
        `Failed to send deactivation email to ${to}: ${error.message}`,
        error.stack,
      );
    }
  }

  /**
   * Tells admins a new mentor is waiting for approval. Throws on failure so the
   * caller can log the outcome; registration must never wait on or fail
   * because of this email.
   */
  async sendNewMentorRegistrationEmail(
    to: string[],
    mentor: { fullName: string; email: string; registeredAt: Date },
    reviewUrl: string | null,
  ): Promise<void> {
    const registeredAt = mentor.registeredAt.toLocaleString('en-PH', {
      timeZone: 'Asia/Manila',
      dateStyle: 'medium',
      timeStyle: 'short',
    });
    const safeEmail = this.escapeHtml(mentor.email);
    const content = [
      this.paragraph(
        'A new mentor has registered and needs your approval before they can start mentoring.',
        '0 0 24px',
      ),
      this.detailTable(
        [
          this.detailRow(
            'Name',
            `<span style="font-weight:700;">${this.escapeHtml(mentor.fullName)}</span>`,
          ),
          this.detailRow(
            'Email',
            `<a href="mailto:${safeEmail}" style="color:${this.brand};text-decoration:none;">${safeEmail}</a>`,
          ),
          this.detailRow('Registered', `${this.escapeHtml(registeredAt)} (PHT)`),
          this.detailRow(
            'Status',
            this.statusBadge('Pending Approval', '#fef9c3', '#a16207'),
            true,
          ),
        ].join(''),
      ),
      reviewUrl ? this.emailButton(reviewUrl, 'Review in Admin Portal') : '',
    ].join('');

    await this.deliverCard(to, 'New Mentor Waiting for Approval', 'New mentor waiting for approval', content);
  }

  async sendMentorReactivationApprovedEmail(to: string, firstName: string): Promise<void> {
    try {
      await this.transporter.sendMail({
        from: this.from,
        to,
        subject: 'Your Mentor Account Has Been Reactivated',
        html: `
          <p>Hi ${this.escapeHtml(firstName)},</p>
          <p>Good news! Your request to reactivate your mentor account on Gurokonekt has been approved.</p>
          <p>You can log in again and continue mentoring.</p>
          <p>Welcome back!</p>
          <p>— The Gurokonekt Team</p>
        `,
      });
    } catch (error: any) {
      this.logger.error(`Failed to send reactivation approval email to ${to}: ${error.message}`, error.stack);
    }
  }

  async sendMentorReactivationRejectedEmail(to: string, firstName: string, reason: string): Promise<void> {
    try {
      await this.transporter.sendMail({
        from: this.from,
        to,
        subject: 'Update on Your Reactivation Request',
        html: `
          <p>Hi ${this.escapeHtml(firstName)},</p>
          <p>We reviewed your request to reactivate your mentor account on Gurokonekt and are unable to approve it at this time.</p>
          <p><strong>Reason:</strong> ${this.escapeHtml(reason)}</p>
          <p>You can log in and submit a new request at any time. If you have questions, please contact our support team.</p>
          <p>— The Gurokonekt Team</p>
        `,
      });
    } catch (error: any) {
      this.logger.error(`Failed to send reactivation rejection email to ${to}: ${error.message}`, error.stack);
    }
  }

  async sendAccountDeactivationEmail(
    to: string,
    firstName: string,
    deactivationUrl: string,
  ): Promise<void> {
    try {
      await this.transporter.sendMail({
        from: this.from,
        to,
        subject: 'Confirm Your Account Deactivation',
        html: `
          <p>Hi ${this.escapeHtml(firstName)},</p>
          <p>We received a request to deactivate your Gurokonekt account.</p>
          <p>If you made this request, click the button below to continue:</p>
          <p>
            <a
              href="${this.escapeHtml(deactivationUrl)}"
              style="display:inline-block;padding:12px 20px;background:#f97316;color:#ffffff;text-decoration:none;border-radius:6px;font-weight:600;"
            >
              Deactivate my account
            </a>
          </p>
          <p>This link expires in 24 hours. Your account will not be deactivated until you submit the reason on the confirmation page.</p>
          <p>If you did not request this, you can safely ignore this email.</p>
          <p>-- The Gurokonekt Team</p>
        `,
      });
    } catch (error: any) {
      this.logger.error(
        `Failed to send account deactivation email to ${to}: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }
}
