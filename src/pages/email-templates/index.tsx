/** Email templates: the emails the CRM sends by itself, saved emails to leads, and the look of every email. */
import { useSearchParams } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/context/auth";
import { AutomaticEmails } from "./automatic-emails";
import { EmailDesignForm } from "./email-design";
import { SavedTemplates } from "./saved-templates";

type Tab = "automatic" | "saved" | "design";

export default function EmailTemplatesPage() {
  const { user } = useAuth();
  const admin = !!user?.is_staff;
  const [params, setParams] = useSearchParams();
  const asked = params.get("tab") as Tab | null;
  const tab: Tab = !admin ? "saved" : asked === "saved" || asked === "design" ? asked : "automatic";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl leading-8 font-semibold tracking-[-0.48px]">Email templates</h1>
      </div>

      {admin ? (
        <Tabs
          value={tab}
          onValueChange={(v) => setParams(v === "automatic" ? {} : { tab: v }, { replace: true })}
          className="space-y-4"
        >
          <TabsList>
            <TabsTrigger value="automatic">Automatic</TabsTrigger>
            <TabsTrigger value="saved">Saved</TabsTrigger>
            <TabsTrigger value="design">Design</TabsTrigger>
          </TabsList>
          <TabsContent value="automatic">
            <AutomaticEmails />
          </TabsContent>
          <TabsContent value="saved">
            <SavedTemplates />
          </TabsContent>
          <TabsContent value="design">
            <EmailDesignForm />
          </TabsContent>
        </Tabs>
      ) : (
        <SavedTemplates />
      )}
    </div>
  );
}
