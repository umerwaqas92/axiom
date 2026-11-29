import { CTAFooter } from "@/components/cta-footer";
import { FAQ } from "@/components/faq";
import { Features } from "@/components/features";
import { Hero } from "@/components/hero";
import { Lifecycle } from "@/components/lifecycle";
import { Pricing } from "@/components/pricing";
import { Proof } from "@/components/proof";
import { SiteHeader } from "@/components/site-header";
import { TrustBar } from "@/components/trust-bar";
import { TrustIntegrations } from "@/components/trust-integrations";
import { UseCases } from "@/components/use-cases";

export default function HomePage() {
  return (
    <main className="min-h-screen overflow-x-clip">
      <SiteHeader />
      <Hero />
      <TrustBar />
      <UseCases />
      <Features />
      <Lifecycle />
      <Proof />
      <TrustIntegrations />
      <Pricing />
      <FAQ />
      <CTAFooter />
    </main>
  );
}
