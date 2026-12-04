import type { Metadata } from "next";
import { CredentialsForm } from "@/components/credentials-form";

export const metadata: Metadata = { title: "Login" };

export default function LoginPage() {
  return <CredentialsForm mode="login" />;
}
