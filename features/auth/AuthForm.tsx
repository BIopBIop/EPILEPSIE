// features/auth/AuthForm.tsx
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { authClient } from "@/features/auth/auth-client";
import {
  authErrorMessage,
  USERNAME_MAX_LENGTH,
  USERNAME_MIN_LENGTH,
  usernameProblem,
} from "@/features/auth/username";
import { Alert, FormMessage } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Choice, Field, Fieldset, hintClasses, Input } from "@/components/ui/Field";
import { cn } from "@/components/ui/cn";
import AuthCard from "@/features/auth/AuthCard";
import { useI18n } from "@/lib/i18n/I18nProvider";

type SignupMethod = "username" | "email";
type Availability = { status: "idle" | "checking" | "available" | "taken" | "invalid"; message: string };

const IDLE: Availability = { status: "idle", message: "" };

export default function AuthForm({ mode }: { mode: "signin" | "signup" }) {
  const isSignup = mode === "signup";
  const { t, format, error: translateError } = useI18n();
  const a = t.auth;

  const [method, setMethod] = useState<SignupMethod>("username");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  // Connexion : un seul champ, identifiant ou email
  const [identifier, setIdentifier] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [availability, setAvailability] = useState<Availability>(IDLE);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);

  const checkTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastCheck = useRef(0);
  useEffect(() => () => {
    if (checkTimer.current) clearTimeout(checkTimer.current);
  }, []);

  const withUsername = isSignup && method === "username";

  // Vérification en direct de l'identifiant, 400 ms après la dernière frappe.
  // Une réponse arrivée après une nouvelle frappe est ignorée (compteur lastCheck).
  function handleUsernameChange(value: string) {
    setUsername(value);
    if (checkTimer.current) clearTimeout(checkTimer.current);
    const checkId = ++lastCheck.current;

    if (!value) return setAvailability(IDLE);
    const problem = usernameProblem(value);
    if (problem) return setAvailability({ status: "invalid", message: translateError(problem) });

    setAvailability({ status: "checking", message: a.checkingUsername });
    checkTimer.current = setTimeout(async () => {
      const result = await authClient.isUsernameAvailable({ username: value });
      if (checkId !== lastCheck.current) return;
      if (result.error) return setAvailability(IDLE);
      setAvailability(
        result.data?.available
          ? { status: "available", message: a.usernameAvailable }
          : { status: "taken", message: translateError("Cet identifiant est déjà pris. Choisis-en un autre.") },
      );
    }, 400);
  }

  async function signUpWithUsername() {
    const problem = usernameProblem(username);
    if (problem) return setError(translateError(problem));

    // Pas d'email : le serveur génère une adresse factice et le compte est vérifié d'office.
    // Le prénom n'est pas demandé : l'identifiant sert de nom affiché.
    const signUp = await authClient.signUp.email({ name: username, email: "", username, password });
    if (signUp.error) return setError(translateError(authErrorMessage(signUp.error)));

    // L'inscription n'ouvre pas de session (vérification d'email active pour les autres comptes)
    const signIn = await authClient.signIn.username({ username, password });
    if (signIn.error) return setError(translateError(authErrorMessage(signIn.error)));
    openCalendar();
  }

  async function signUpWithEmail() {
    const result = await authClient.signUp.email({ name, email, password, callbackURL: "/calendrier" });
    if (result.error) return setError(translateError(authErrorMessage(result.error)));
    setInfo(a.accountCreated);
  }

  async function signIn() {
    const value = identifier.trim();
    // Un « @ » désigne un email : les identifiants n'en contiennent jamais
    if (value.includes("@")) {
      const result = await authClient.signIn.email({ email: value, password, callbackURL: "/calendrier" });
      if (result.error) {
        return setError(
          result.error.status === 403
            ? a.emailNotConfirmed
            : translateError(authErrorMessage(result.error)),
        );
      }
    } else {
      const result = await authClient.signIn.username({ username: value, password });
      if (result.error) {
        // Format invalide ou compte inconnu : même message, rien n'indique si le compte existe
        return setError(
          result.error.status === 429
            ? translateError(authErrorMessage(result.error))
            : translateError("Identifiant ou mot de passe incorrect."),
        );
      }
    }
    openCalendar();
  }

  function openCalendar() {
    // Navigation complète volontaire : vide le cache et l'état de l'utilisateur précédent
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/calendrier");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setInfo("");
    setLoading(true);
    try {
      if (!isSignup) await signIn();
      else if (method === "username") await signUpWithUsername();
      else await signUpWithEmail();
    } finally {
      setLoading(false);
    }
  }

  function chooseMethod(value: SignupMethod) {
    setMethod(value);
    setError("");
    setInfo("");
  }

  const linkClass = "font-semibold text-brand-text underline-offset-4 hover:underline";

  return (
    <AuthCard
      title={isSignup ? a.signUpTitle : a.signInTitle}
      footer={
        isSignup ? (
          <>{a.haveAccount} <Link href="/connexion" className={linkClass}>{a.signInButton}</Link></>
        ) : (
          <>{a.noAccount} <Link href="/inscription" className={linkClass}>{a.signUpLink}</Link></>
        )
      }
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {isSignup && (
          <Fieldset legend={a.methodLegend}>
            <div className="grid gap-2 sm:grid-cols-2">
              <Choice
                type="radio"
                name="methode"
                value="username"
                checked={method === "username"}
                onChange={() => chooseMethod("username")}
                label={a.withUsername}
                className="rounded-xl border border-line px-3 py-2.5 has-[:checked]:border-brand-line has-[:checked]:bg-brand-soft"
              />
              <Choice
                type="radio"
                name="methode"
                value="email"
                checked={method === "email"}
                onChange={() => chooseMethod("email")}
                label={a.withEmail}
                className="rounded-xl border border-line px-3 py-2.5 has-[:checked]:border-brand-line has-[:checked]:bg-brand-soft"
              />
            </div>
          </Fieldset>
        )}

        {!isSignup && (
          <Field label={a.identifierOrEmail}>
            <Input
              type="text"
              required
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
            />
          </Field>
        )}

        {withUsername && (
          <div>
            <Field label={a.username}>
              <Input
                type="text"
                required
                minLength={USERNAME_MIN_LENGTH}
                maxLength={USERNAME_MAX_LENGTH}
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                aria-describedby="identifiant-aide identifiant-statut"
                value={username}
                onChange={(e) => handleUsernameChange(e.target.value)}
              />
            </Field>
            <p id="identifiant-aide" className={hintClasses}>
              {format(a.usernameHelp, { min: USERNAME_MIN_LENGTH, max: USERNAME_MAX_LENGTH })}
            </p>
            <p
              id="identifiant-statut"
              aria-live="polite"
              className={cn(
                "mt-1 text-xs",
                availability.status === "available"
                  ? "text-success-text"
                  : availability.status === "taken" || availability.status === "invalid"
                    ? "text-danger-text"
                    : "text-ink-muted",
              )}
            >
              {availability.message}
            </p>
          </div>
        )}

        {isSignup && method === "email" && (
          <>
            <Field label={a.firstName}>
              <Input type="text" required value={name} onChange={(e) => setName(e.target.value)} />
            </Field>
            <Field label={a.email}>
              <Input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </Field>
          </>
        )}

        <Field label={a.passwordLabel}>
          <Input
            type="password"
            required
            minLength={8}
            autoComplete={isSignup ? "new-password" : "current-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>

        {withUsername && (
          <Alert tone="warning">
            <p>
              <strong>{a.warning}</strong> {a.noEmailWarning}
            </p>
          </Alert>
        )}

        {!isSignup && (
          <p className="text-right text-sm">
            <Link href="/mot-de-passe-oublie" className={linkClass}>
              {a.forgotPassword}
            </Link>
          </p>
        )}

        {isSignup && (
          <p className="text-xs leading-5 text-ink-muted">
            {a.consentBefore}{" "}
            <Link href="/confidentialite" className="text-brand-text underline" target="_blank">
              {a.consentLink}
            </Link>
            {a.consentAfter}
          </p>
        )}

        {error && <FormMessage tone="error">{error}</FormMessage>}
        {info && (
          <p role="status" className="text-sm text-success-text">
            {info}
          </p>
        )}

        <Button type="submit" size="lg" block disabled={loading}>
          {loading ? a.pleaseWait : isSignup ? a.signUpButton : a.signInButton}
        </Button>
      </form>
    </AuthCard>
  );
}
