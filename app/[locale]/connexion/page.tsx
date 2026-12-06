import AuthForm from "@/features/auth/AuthForm";
import { AuthScreen } from "@/features/auth/AuthCard";
import DevLoginButton from "@/features/auth/DevLoginButton";
import { isDevLoginEnabled } from "@/features/auth/dev-login-config";

export default function ConnexionPage() {
  return (
    <AuthScreen>
      <AuthForm mode="signin" />
      {isDevLoginEnabled() && <DevLoginButton />}
    </AuthScreen>
  );
}
