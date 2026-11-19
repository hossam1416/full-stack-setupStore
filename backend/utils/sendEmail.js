import nodemailer from "nodemailer";

// Gmail account + app password from .env (used for the reset password email)
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

export async function sendEmail({ to, subject, html }) {
  await transporter.sendMail({
    from: `"Setup Store" <${process.env.EMAIL_USER}>`,
    to,
    subject,
    html,
  });
}
