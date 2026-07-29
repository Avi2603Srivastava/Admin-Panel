import nodemailer from "nodemailer";

const sendEmail = async (to, subject, html) => {
  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: "shahushipra@gmail.com",     
      pass: "bjzdpifvndhioqmc"         
    }
  });

  await transporter.sendMail({
    from: "shahushipragmail@gmail.com", 
    to,
    subject,
    html
  });
};

export default sendEmail;