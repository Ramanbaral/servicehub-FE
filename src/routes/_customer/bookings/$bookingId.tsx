import { Link, createFileRoute } from '@tanstack/react-router'
import { ArrowLeft, FileText } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'

export const Route = createFileRoute('/_customer/bookings/$bookingId')({
  component: BookingDetailPlaceholderPage,
})

function BookingDetailPlaceholderPage() {
  const { bookingId } = Route.useParams()

  return (
    <Card className="border-emerald-200/70 dark:border-emerald-800/50">
      <CardHeader>
        <div className="mb-1 flex size-10 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600">
          <FileText className="size-5" aria-hidden="true" />
        </div>
        <CardTitle>Booking Details</CardTitle>
        <CardDescription>Booking #{bookingId}</CardDescription>
      </CardHeader>
      <CardContent className="text-sm text-muted-foreground">
        Detailed booking view for order #{bookingId} coming soon.
      </CardContent>
      <CardFooter>
        <Button
          variant="outline"
          nativeButton={false}
          render={<Link to="/dashboard" />}
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to Dashboard
        </Button>
      </CardFooter>
    </Card>
  )
}

