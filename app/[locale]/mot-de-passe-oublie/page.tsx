import ForgotPasswordForm from "@/features/auth/ForgotPasswordForm";
import { AuthScreen } from "@/features/auth/AuthCard";

export default function MotDePasseOubliePage() {
  return (
    <AuthScreen>
      <ForgotPasswordForm />
    </AuthScreen>
  );
}
