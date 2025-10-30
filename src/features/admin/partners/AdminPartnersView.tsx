import { WeightConfigForm } from "./components/WeightConfigForm";
import { PartnerList } from "./components/PartnerList";

export function AdminPartnersView() {
  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-2">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold">Partner Directory</h1>
          <p className="text-muted-foreground">
            Manage partner sponsorship badges and ranking weightings.
          </p>
        </div>
      </div>
      <div className="grid gap-8 lg:grid-cols-[2fr_1fr]">
        <div className="space-y-6">
          <h2 className="text-lg font-semibold">All partners</h2>
          <PartnerList />
        </div>
        <WeightConfigForm />
      </div>
    </div>
  );
}
