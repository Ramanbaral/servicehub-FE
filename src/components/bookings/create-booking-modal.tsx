import { useEffect, useMemo, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate } from '@tanstack/react-router'
import { format, startOfToday } from 'date-fns'
import {
  AlertCircle,
  CalendarIcon,
  Clock,
  Loader2,
  Sparkles,
} from 'lucide-react'
import { Controller, useForm } from 'react-hook-form'
import toast from 'react-hot-toast'

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { Textarea } from '@/components/ui/textarea'
import { applyApiFormErrors, getApiErrorMessage, isUnauthorizedError } from '@/lib/api'
import { createBooking } from '@/lib/bookings'
import { formatCurrency } from '@/lib/format'
import {
  type Booking,
  type CreateBookingFormValues,
  type CreateBookingParsedValues,
  type Service,
  combineBookingDateAndTime,
  createBookingFormSchema,
} from '@/lib/schemas'
import { cn } from '@/lib/utils'

export interface CreateBookingModalProps {
  service: Service | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess?: (booking: Booking) => void | Promise<void>
}

interface TimeSlotOption {
  value: string
  label: string
}

function buildTimeSlots(): TimeSlotOption[] {
  const slots: TimeSlotOption[] = []
  for (let hour = 8; hour <= 20; hour += 1) {
    for (const minute of [0, 30]) {
      if (hour === 20 && minute > 0) continue
      const value = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
      const period = hour >= 12 ? 'PM' : 'AM'
      const hour12 = hour % 12 === 0 ? 12 : hour % 12
      const label = `${String(hour12).padStart(2, '0')}:${String(minute).padStart(2, '0')} ${period}`
      slots.push({ value, label })
    }
  }
  return slots
}

const TIME_SLOTS = buildTimeSlots()
const TIME_SLOT_LABELS = new Map(TIME_SLOTS.map((s) => [s.value, s.label]))

export function CreateBookingModal({
  service,
  open,
  onOpenChange,
  onSuccess,
}: CreateBookingModalProps) {
  const navigate = useNavigate()
  const [datePopoverOpen, setDatePopoverOpen] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const form = useForm<
    CreateBookingFormValues,
    unknown,
    CreateBookingParsedValues
  >({
    resolver: zodResolver(createBookingFormSchema),
    defaultValues: {
      bookingDate: undefined,
      bookingTime: '',
      notes: '',
    },
    mode: 'onTouched',
  })

  useEffect(() => {
    if (!open) {
      setDatePopoverOpen(false)
      setSubmitError(null)
    }
  }, [open])

  useEffect(() => {
    setSubmitError(null)
    form.reset({
      bookingDate: undefined,
      bookingTime: '',
      notes: '',
    })
  }, [service?.id, form])

  const todayStart = useMemo(() => startOfToday(), [])
  const isSubmitting = form.formState.isSubmitting

  function handleDialogOpenChange(nextOpen: boolean) {
    if (!nextOpen && isSubmitting) return
    onOpenChange(nextOpen)
  }

  async function onSubmit(values: CreateBookingParsedValues) {
    if (!service) return
    setSubmitError(null)

    const scheduledDateTime = combineBookingDateAndTime(
      values.bookingDate,
      values.bookingTime
    )
    const timeLabel =
      TIME_SLOT_LABELS.get(values.bookingTime) ?? values.bookingTime

    try {
      const created = await createBooking({
        serviceId: service.id,
        scheduledAt: scheduledDateTime.toISOString(),
        notes: values.notes || undefined,
      })

      form.reset({
        bookingDate: undefined,
        bookingTime: '',
        notes: '',
      })
      onOpenChange(false)

      if (onSuccess) {
        await onSuccess(created)
      }

      toast.success((t) => (
        <div className="flex items-center gap-3">
          <div className="min-w-0 space-y-0.5">
            <p className="font-medium text-foreground">Booking requested!</p>
            <p className="truncate text-xs text-muted-foreground">
              {service.title} · {format(scheduledDateTime, 'MMM d, yyyy')} at{' '}
              {timeLabel}
            </p>
          </div>
          <Button
            type="button"
            size="xs"
            variant="outline"
            className="shrink-0 border-emerald-200/70 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20 dark:border-emerald-800/50 dark:text-emerald-300"
            onClick={() => {
              toast.dismiss(t.id)
              void navigate({ to: '/bookings' })
            }}
          >
            My Bookings
          </Button>
        </div>
      ))
    } catch (error) {
      if (isUnauthorizedError(error)) {
        onOpenChange(false)
        return
      }
      applyApiFormErrors(error, form.setError, {
        scheduled_at: 'bookingTime',
        notes: 'notes',
      })
      setSubmitError(
        getApiErrorMessage(
          error,
          'Could not create your booking. Please check your details and try again.'
        )
      )
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleDialogOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Book Service</DialogTitle>
          <DialogDescription>
            Choose your preferred date, time, and any special instructions.
          </DialogDescription>
        </DialogHeader>

        {service && (
          <div className="flex items-center justify-between gap-3 rounded-lg border border-emerald-200/70 bg-emerald-500/10 p-3.5 text-emerald-700 dark:border-emerald-800/50 dark:text-emerald-300">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 text-xs font-medium">
                  <Sparkles className="size-3.5" aria-hidden="true" />
                  Selected Service
                </span>
                <Badge
                  variant="outline"
                  className="border-emerald-200/70 bg-background/80 text-emerald-700 dark:border-emerald-800/50 dark:text-emerald-300"
                >
                  {service.category || 'General'}
                </Badge>
              </div>
              <p className="truncate text-sm font-semibold text-foreground">
                {service.title}
              </p>
            </div>
            <div className="shrink-0 text-right">
              <p className="text-lg font-bold tracking-tight tabular-nums">
                {formatCurrency(service.price)}
              </p>
              {typeof service.durationMinutes === 'number' && (
                <p className="text-xs text-muted-foreground">
                  ~{service.durationMinutes} min
                </p>
              )}
            </div>
          </div>
        )}

        <Separator className="bg-emerald-200/60 dark:bg-emerald-800/40" />

        <form
          onSubmit={form.handleSubmit(onSubmit)}
          noValidate
          className="space-y-4"
        >
          {submitError && (
            <Alert variant="destructive">
              <AlertCircle aria-hidden="true" />
              <AlertTitle>Booking failed</AlertTitle>
              <AlertDescription>{submitError}</AlertDescription>
            </Alert>
          )}

          <FieldGroup className="gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              {/* Booking Date */}
              <Controller
                name="bookingDate"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="booking-date-trigger">
                      Booking Date
                    </FieldLabel>
                    <Popover
                      open={datePopoverOpen}
                      onOpenChange={setDatePopoverOpen}
                    >
                      <PopoverTrigger
                        render={
                          <Button
                            id="booking-date-trigger"
                            type="button"
                            variant="outline"
                            disabled={isSubmitting}
                            aria-invalid={fieldState.invalid}
                            aria-describedby={
                              fieldState.invalid
                                ? 'booking-date-error'
                                : undefined
                            }
                            className={cn(
                              'h-10 w-full justify-start gap-2 font-normal focus-visible:border-emerald-600 focus-visible:ring-emerald-600/30',
                              field.value
                                ? 'border-emerald-200/70 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/15 dark:border-emerald-800/50 dark:text-emerald-300'
                                : 'text-muted-foreground'
                            )}
                          />
                        }
                      >
                        <CalendarIcon className="size-4 shrink-0" aria-hidden="true" />
                        <span className="truncate">
                          {field.value
                            ? format(field.value, 'PPP')
                            : 'Pick a date'}
                        </span>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={field.value}
                          onSelect={(date) => {
                            field.onChange(date)
                            field.onBlur()
                            setDatePopoverOpen(false)
                            if (
                              form.getValues('bookingTime') &&
                              (form.formState.touchedFields.bookingTime ||
                                form.formState.isSubmitted)
                            ) {
                              void form.trigger('bookingTime')
                            }
                          }}
                          disabled={{ before: todayStart }}
                        />
                      </PopoverContent>
                    </Popover>
                    {fieldState.invalid && (
                      <FieldError
                        id="booking-date-error"
                        errors={[fieldState.error]}
                      />
                    )}
                  </Field>
                )}
              />

              {/* Booking Time */}
              <Controller
                name="bookingTime"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="booking-time-trigger">
                      Booking Time
                    </FieldLabel>
                    <Select
                      value={field.value}
                      disabled={isSubmitting}
                      onValueChange={(value) => {
                        field.onChange(value ?? '')
                        field.onBlur()
                      }}
                    >
                      <SelectTrigger
                        id="booking-time-trigger"
                        aria-invalid={fieldState.invalid}
                        aria-describedby={
                          fieldState.invalid ? 'booking-time-error' : undefined
                        }
                        className={cn(
                          'w-full data-[size=default]:h-10 focus-visible:border-emerald-600 focus-visible:ring-emerald-600/30',
                          field.value &&
                            'border-emerald-200/70 bg-emerald-500/10 text-emerald-700 dark:border-emerald-800/50 dark:text-emerald-300'
                        )}
                      >
                        <span className="flex items-center gap-2 truncate">
                          <Clock
                            className="size-4 shrink-0 text-muted-foreground"
                            aria-hidden="true"
                          />
                          <SelectValue placeholder="Select time">
                            {(value: string | null) =>
                              value
                                ? (TIME_SLOT_LABELS.get(value) ?? value)
                                : 'Select time'
                            }
                          </SelectValue>
                        </span>
                      </SelectTrigger>
                      <SelectContent>
                        {TIME_SLOTS.map((slot) => (
                          <SelectItem key={slot.value} value={slot.value}>
                            {slot.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {fieldState.invalid && (
                      <FieldError
                        id="booking-time-error"
                        errors={[fieldState.error]}
                      />
                    )}
                  </Field>
                )}
              />
            </div>

            {/* Booking Details / Notes */}
            <Controller
              name="notes"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="booking-notes">
                    Booking Details &amp; Notes
                  </FieldLabel>
                  <Textarea
                    {...field}
                    id="booking-notes"
                    rows={3}
                    disabled={isSubmitting}
                    placeholder="Share address details, access instructions, or specific requests..."
                    aria-invalid={fieldState.invalid}
                    aria-describedby={
                      fieldState.invalid
                        ? 'booking-notes-hint booking-notes-error'
                        : 'booking-notes-hint'
                    }
                    className="focus-visible:border-emerald-600 focus-visible:ring-emerald-600/30"
                  />
                  <FieldDescription id="booking-notes-hint">
                    Optional ({(field.value ?? '').length}/1000 characters)
                  </FieldDescription>
                  {fieldState.invalid && (
                    <FieldError
                      id="booking-notes-error"
                      errors={[fieldState.error]}
                    />
                  )}
                </Field>
              )}
            />
          </FieldGroup>

          <DialogFooter className="mt-2">
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={() => handleDialogOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting || !service?.isAvailable}
              className="bg-emerald-600 text-white hover:bg-emerald-700"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Confirming Booking...
                </>
              ) : (
                'Confirm Booking'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
