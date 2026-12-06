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
import { useI18n } from "@/lib/i18n/I18nProvider";

type SignupMethod = "username" | "email";
type Availability = { status: "idle" | "checking" | "available" | "taken" | "invalid"; message: string };

const IDLE: Availability = { status: "idle", message: "" };
const inputClass = "w-full rounded border bg-transparent p-2";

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

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-4 rounded-xl border p-6">
      <h1 className="text-2xl font-bold">
        {isSignup ? a.signUpTitle : a.signInTitle}
      </h1>

      {isSignup && (
        <fieldset className="space-y-2 text-sm">
          <legend className="mb-1">{a.methodLegend}</legend>
          <label className="flex items-center gap-2">
            <input
              type="radio"
              name="methode"
              value="username"
              checked={method === "username"}
              onChange={() => chooseMethod("username")}
            />
            {a.withUsername}
          </label>
          <label className="flex items-center gap-2">
            <input
              type="radio"
              name="methode"
              value="email"
              checked={method === "email"}
              onChange={() => chooseMethod("email")}
            />
            {a.withEmail}
          </label>
        </fieldset>
      )}

      {!isSignup && (
        <label className="block text-sm">
          <span className="mb-1 block">{a.identifierOrEmail}</span>
          <input
            type="text"
            required
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            className={inputClass}
          />
        </label>
      )}

      {withUsername && (
        <div className="text-sm">
          <label className="block">
            <span className="mb-1 block">{a.username}</span>
            <input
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
              className={inputClass}
            />
          </label>
          <p id="identifiant-aide" className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            {format(a.usernameHelp, { min: USERNAME_MIN_LENGTH, max: USERNAME_MAX_LENGTH })}
          </p>
          <p
            id="identifiant-statut"
            aria-live="polite"
            className={
              availability.status === "available"
                ? "mt-1 text-xs text-green-700 dark:text-green-400"
                : availability.status === "taken" || availability.status === "invalid"
                  ? "mt-1 text-xs text-red-600 dark:text-red-400"
                  : "mt-1 text-xs text-gray-500 dark:text-gray-400"
            }
          >
            {availability.message}
          </p>
        </div>
      )}

      {isSignup && method === "email" && (
        <>
          <label className="block text-sm">
            <span className="mb-1 block">{a.firstName}</span>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputClass}
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block">{a.email}</span>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClass}
            />
          </label>
        </>
      )}

      <label className="block text-sm">
        <span className="mb-1 block">{a.passwordLabel}</span>
        <input
          type="password"
          required
          minLength={8}
          autoComplete={isSignup ? "new-password" : "current-password"}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={inputClass}
        />
      </label>

      {withUsername && (
        <p className="rounded border border-amber-500 p-2 text-sm">
          <strong>{a.warning}</strong> {a.noEmailWarning}
        </p>
      )}

      {!isSignup && (
        <p className="text-right text-sm">
          <Link href="/mot-de-passe-oublie" className="underline">
            {a.forgotPassword}
          </Link>
        </p>
      )}

      {isSignup && (
        <p className="text-xs text-gray-500 dark:text-gray-400">
          {a.consentBefore}{" "}
          <Link href="/confidentialite" className="underline" target="_blank">
            {a.consentLink}
          </Link>
          {a.consentAfter}
        </p>
      )}

      {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>}
      {info && (
        <p role="status" className="text-sm text-green-700 dark:text-green-400">
          {info}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded bg-blue-600 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
      >
        {loading ? a.pleaseWait : isSignup ? a.signUpButton : a.signInButton}
      </button>

      <p className="text-center text-sm text-gray-500 dark:text-gray-400">
        {isSignup ? (
          <>{a.haveAccount} <Link href="/connexion" className="underline">{a.signInButton}</Link></>
        ) : (
          <>{a.noAccount} <Link href="/inscription" className="underline">{a.signUpLink}</Link></>
        )}
      </p>
    </form>
  );
}
