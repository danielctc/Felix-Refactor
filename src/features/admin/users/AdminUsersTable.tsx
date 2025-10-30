import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const AdminUsersTable = () => {
  return (
    <Card>
      <CardHeader>
        <CardTitle>User approvals</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">
          User management features are not yet configured.
        </p>
      </CardContent>
    </Card>
  );
};
