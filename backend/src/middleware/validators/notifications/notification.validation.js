import Joi from "joi";

export const sendNotificationSchema = Joi.object({
  subject: Joi.string().trim().max(200).required(),
  message: Joi.string().trim().max(10000).required(),
  audience: Joi.string().valid("parents", "students", "both", "custom").required(),
  customEmail: Joi.when("audience", {
    is: "custom",
    then: Joi.string().trim().email().required(),
    otherwise: Joi.string().allow("").optional(),
  }),
});