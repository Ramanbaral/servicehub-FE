import { useEffect, useMemo, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { AlertCircle, Loader2 } from 'lucide-react'
import { Controller, useForm } from 'react-hook-form'
import toast from 'react-hot-toast'

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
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
import { Input } from '@/components/ui/input'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { createAdminService, updateAdminService } from '@/lib/admin'
import {
  applyApiFormErrors,
  getApiErrorMessage,
  isUnauthorizedError,
} from '@/lib/api'
import {
  type Service,
  type ServiceFormInput,
  type ServiceFormOutput,
  serviceFormSchema,
} from '@/lib/schemas'

export interface ServiceFormDialogProps {
  mode: 'create' | 'edit'
  service?: Service | null
  existingCategories?: string[]
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess?: (
    service: Service,
    mode: 'create' | 'edit'
  ) => void | Promise<void>
}

const DEFAULT_CATEGORY_SUGGESTIONS = [
  'Cleaning',
  'HVAC',
  'Plumbing',
  'Electrical',
  'Outdoor',
  'Appliance Repair',
]

export function ServiceFormDialog({
  mode,
  service,
  existingCategories = [],
  open,
  onOpenChange,
  onSuccess,
}: ServiceFormDialogProps) {
  const [submitError, setSubmitError] = useState<string | null>(null)

  const categorySuggestions = useMemo(() => {
    return Array.from(
      new Set([...existingCategories, ...DEFAULT_CATEGORY_SUGGESTIONS])
    ).sort((a, b) => a.localeCompare(b))
  }, [existingCategories])

  const form = useForm<ServiceFormInput, unknown, ServiceFormOutput>({
    resolver: zodResolver(serviceFormSchema),
    defaultValues: {
      title: '',
      category: '',
      price: '',
      durationMinutes: 60,
      description: '',
      isAvailable: true,
    },
    mode: 'onTouched',
  })

  useEffect(() => {
    if (!open) {
      setSubmitError(null)
      return
    }

    setSubmitError(null)
    if (mode === 'edit' && service) {
      form.reset({
        title: service.title,
        category: service.category ?? '',
        price: service.price.toFixed(2),
        durationMinutes: service.durationMinutes,
        description: service.description ?? '',
        isAvailable: service.isAvailable,
      })
    } else {
      form.reset({
        title: '',
        category: '',
        price: '',
        durationMinutes: 60,
        description: '',
        isAvailable: true,
      })
    }
  }, [open, mode, service, form])

  const isSubmitting = form.formState.isSubmitting

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen && isSubmitting) return
    onOpenChange(nextOpen)
  }

  async function onSubmit(values: ServiceFormOutput) {
    setSubmitError(null)

    try {
      const saved =
        mode === 'edit' && service
          ? await updateAdminService(service.id, values)
          : await createAdminService(values)

      onOpenChange(false)
      if (onSuccess) {
        await onSuccess(saved, mode)
      }

      toast.success(
        mode === 'edit'
          ? `Service "${saved.title}" has been updated.`
          : `Service "${saved.title}" has been added to the catalog.`
      )
    } catch (error) {
      if (isUnauthorizedError(error)) {
        onOpenChange(false)
        return
      }
      applyApiFormErrors(error, form.setError, {
        name: 'title',
        category: 'category',
        price: 'price',
        duration_minutes: 'durationMinutes',
        description: 'description',
        is_available: 'isAvailable',
      })
      setSubmitError(
        getApiErrorMessage(
          error,
          mode === 'edit'
            ? 'Failed to update service. Please check your input and try again.'
            : 'Failed to create service. Please check your input and try again.'
        )
      )
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {mode === 'edit' ? 'Edit Service' : 'Add New Service'}
          </DialogTitle>
          <DialogDescription>
            {mode === 'edit'
              ? 'Update service details, pricing, and booking availability.'
              : 'Create a new service offering for customers to browse and book.'}
          </DialogDescription>
        </DialogHeader>

        <Separator className="bg-emerald-200/60 dark:bg-emerald-800/40" />

        <form
          onSubmit={form.handleSubmit(onSubmit)}
          noValidate
          className="space-y-4"
        >
          {submitError && (
            <Alert variant="destructive">
              <AlertCircle aria-hidden="true" />
              <AlertTitle>Unable to save service</AlertTitle>
              <AlertDescription>{submitError}</AlertDescription>
            </Alert>
          )}

          <FieldGroup className="gap-4">
            <Controller
              name="title"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="service-form-title">
                    Service Title
                  </FieldLabel>
                  <Input
                    {...field}
                    id="service-form-title"
                    disabled={isSubmitting}
                    placeholder="e.g., Home Deep Cleaning"
                    aria-invalid={fieldState.invalid}
                    aria-describedby={
                      fieldState.invalid ? 'service-form-title-error' : undefined
                    }
                    className="h-10 focus-visible:border-emerald-600 focus-visible:ring-emerald-600/30"
                  />
                  {fieldState.invalid && (
                    <FieldError
                      id="service-form-title-error"
                      errors={[fieldState.error]}
                    />
                  )}
                </Field>
              )}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <Controller
                name="category"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="service-form-category">
                      Category
                    </FieldLabel>
                    <Input
                      {...field}
                      id="service-form-category"
                      disabled={isSubmitting}
                      placeholder="e.g., Cleaning"
                      aria-invalid={fieldState.invalid}
                      aria-describedby={
                        fieldState.invalid
                          ? 'service-form-category-error'
                          : undefined
                      }
                      className="h-10 focus-visible:border-emerald-600 focus-visible:ring-emerald-600/30"
                    />
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {categorySuggestions.slice(0, 4).map((cat) => (
                        <Button
                          key={cat}
                          type="button"
                          variant="outline"
                          size="xs"
                          disabled={isSubmitting}
                          className="border-emerald-200/70 text-[11px] hover:bg-emerald-500/10 hover:text-emerald-700 dark:border-emerald-800/50 dark:hover:text-emerald-300"
                          onClick={() => {
                            form.setValue('category', cat, {
                              shouldValidate: true,
                              shouldDirty: true,
                              shouldTouch: true,
                            })
                          }}
                        >
                          {cat}
                        </Button>
                      ))}
                    </div>
                    {fieldState.invalid && (
                      <FieldError
                        id="service-form-category-error"
                        errors={[fieldState.error]}
                      />
                    )}
                  </Field>
                )}
              />

              <Controller
                name="price"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="service-form-price">
                      Price (USD)
                    </FieldLabel>
                    <Input
                      id="service-form-price"
                      name={field.name}
                      ref={field.ref}
                      type="number"
                      step="0.01"
                      min="0"
                      inputMode="decimal"
                      disabled={isSubmitting}
                      value={
                        typeof field.value === 'string' ||
                        typeof field.value === 'number'
                          ? String(field.value)
                          : ''
                      }
                      onChange={(e) => field.onChange(e.target.value)}
                      onBlur={field.onBlur}
                      placeholder="99.00"
                      aria-invalid={fieldState.invalid}
                      aria-describedby={
                        fieldState.invalid
                          ? 'service-form-price-error'
                          : undefined
                      }
                      className="h-10 focus-visible:border-emerald-600 focus-visible:ring-emerald-600/30"
                    />
                    {fieldState.invalid && (
                      <FieldError
                        id="service-form-price-error"
                        errors={[fieldState.error]}
                      />
                    )}
                  </Field>
                )}
              />
            </div>

            <Controller
              name="durationMinutes"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="service-form-duration">
                    Estimated Duration (minutes)
                  </FieldLabel>
                  <Input
                    id="service-form-duration"
                    name={field.name}
                    ref={field.ref}
                    type="number"
                    step="1"
                    min="1"
                    max="1440"
                    inputMode="numeric"
                    disabled={isSubmitting}
                    value={
                      typeof field.value === 'string' ||
                      typeof field.value === 'number'
                        ? String(field.value)
                        : ''
                    }
                    onChange={(e) => field.onChange(e.target.value)}
                    onBlur={field.onBlur}
                    placeholder="60"
                    aria-invalid={fieldState.invalid}
                    aria-describedby={
                      fieldState.invalid
                        ? 'service-form-duration-error'
                        : undefined
                    }
                    className="h-10 focus-visible:border-emerald-600 focus-visible:ring-emerald-600/30"
                  />
                  {fieldState.invalid && (
                    <FieldError
                      id="service-form-duration-error"
                      errors={[fieldState.error]}
                    />
                  )}
                </Field>
              )}
            />

            <Controller
              name="description"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="service-form-description">
                    Description
                  </FieldLabel>
                  <Textarea
                    {...field}
                    id="service-form-description"
                    rows={4}
                    disabled={isSubmitting}
                    placeholder="Describe what is included in this service, scope of work, and key benefits..."
                    aria-invalid={fieldState.invalid}
                    aria-describedby={
                      fieldState.invalid
                        ? 'service-form-desc-hint service-form-desc-error'
                        : 'service-form-desc-hint'
                    }
                    className="focus-visible:border-emerald-600 focus-visible:ring-emerald-600/30"
                  />
                  <FieldDescription id="service-form-desc-hint">
                    Required ({field.value.length}/2000)
                  </FieldDescription>
                  {fieldState.invalid && (
                    <FieldError
                      id="service-form-desc-error"
                      errors={[fieldState.error]}
                    />
                  )}
                </Field>
              )}
            />

            <Controller
              name="isAvailable"
              control={form.control}
              render={({ field }) => (
                <div className="flex items-center justify-between gap-4 rounded-lg border border-emerald-200/70 bg-emerald-500/5 p-3 dark:border-emerald-800/50">
                  <div className="space-y-0.5">
                    <FieldLabel htmlFor="service-form-available">
                      Available for booking
                    </FieldLabel>
                    <p className="text-xs text-muted-foreground">
                      When enabled, customers can discover and book this service.
                    </p>
                  </div>
                  <Switch
                    id="service-form-available"
                    checked={field.value}
                    disabled={isSubmitting}
                    className="data-checked:bg-emerald-600"
                    onCheckedChange={field.onChange}
                  />
                </div>
              )}
            />
          </FieldGroup>

          <DialogFooter className="mt-2">
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={() => handleOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="bg-emerald-600 text-white hover:bg-emerald-700"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Saving...
                </>
              ) : (
                'Save Service'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

