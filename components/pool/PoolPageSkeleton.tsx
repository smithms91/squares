import {
  Card,
  CardContent,
  CardHeader,
} from "@/components/ui/card";

export function PoolPageSkeleton() {
  return (
    <div className="space-y-8 animate-pulse motion-reduce:animate-none">
      <header className="space-y-2">
        <div className="h-8 w-64 bg-muted rounded" />
        <div className="h-5 w-48 bg-muted rounded" />
        <div className="h-4 w-32 bg-muted rounded mt-4" />
      </header>

      <Card>
        <CardHeader>
          <div className="h-6 w-32 bg-muted rounded" />
          <div className="h-4 w-full max-w-md bg-muted rounded mt-2" />
        </CardHeader>
        <CardContent>
          <div
            className="grid gap-px bg-border rounded-lg overflow-hidden"
            style={{
              gridTemplateColumns: "repeat(11, 2rem)",
              gridTemplateRows: "repeat(11, 2rem)",
            }}
          >
            {Array.from({ length: 121 }, (_, i) => (
              <div key={i} className="bg-muted" />
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="h-4 w-24 bg-muted rounded" />
    </div>
  );
}
