import { Link, createFileRoute } from '@tanstack/react-router'
import { ArrowLeft, Users } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'

export const Route = createFileRoute('/admin/users')({
  component: AdminUsersPlaceholderPage,
})

function AdminUsersPlaceholderPage() {
  return (
    <Card className="border-emerald-200/70 dark:border-emerald-800/50">
      <CardHeader>
        <div className="mb-1 flex size-10 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
          <Users className="size-5" aria-hidden="true" />
        </div>
        <CardTitle>Registered Users</CardTitle>
        <CardDescription>
          View registered customers and administrator accounts.
        </CardDescription>
      </CardHeader>
      <CardContent className="text-sm text-muted-foreground">
        Full admin users directory coming soon.
      </CardContent>
      <CardFooter>
        <Button
          variant="outline"
          nativeButton={false}
          render={<Link to="/admin" />}
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to Admin Overview
        </Button>
      </CardFooter>
    </Card>
  )
}

