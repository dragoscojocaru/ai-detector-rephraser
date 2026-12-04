import { Detector } from "@/components/detector";
import { getSession } from "@/lib/session";

export default async function HomePage() {
  const session = await getSession();
  return <Detector signedIn={Boolean(session)} />;
}
