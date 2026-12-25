import Joi from "joi";

const RECIPIENTS = ["parent", "student", "both"];


export const sendCertificateEmailSchema = Joi.object({
  certificateNo: Joi.string()
    .trim()
    .max(100)
    .pattern(/^[A-Za-z0-9-]+$/)
    .required(),

  recipient: Joi.string()
    .valid(...RECIPIENTS)
    .required(),

  pdfBase64: Joi.string().base64().required(),
}).unknown(false);