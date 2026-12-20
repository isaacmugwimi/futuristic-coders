// import ResetPassword from "@/src/components/reset-password/ResetPassword";

import ResetPassword from "@/src/components/ResetPassword/ResetPassword";

export const metadata = {
  title: "Reset password | Futuristic Coders Admin",

  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function ResetPasswordPage() {
  return <ResetPassword />;
}
