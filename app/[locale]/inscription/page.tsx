import AuthForm from "@/features/auth/AuthForm";
import { AuthScreen } from "@/features/auth/AuthCard";

export default function InscriptionPage() {
  return (
    <AuthScreen>
      <AuthForm mode="signup" />
    </AuthScreen>
  );
}
