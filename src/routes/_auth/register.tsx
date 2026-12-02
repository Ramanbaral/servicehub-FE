import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  Link,
  createFileRoute,
  redirect,
  useNavigate,
} from '@tanstack/react-router'
import { AlertCircle, Eye, EyeOff, Lock, Mail, User } from 'lucide-react'
import { Controller, useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import { z } from 'zod'

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/components/ui/input-group'
import { applyApiFormErrors, getApiErrorMessage } from '@/lib/api'
import { ensureCurrentUser, getAuthState, registerUser } from '@/lib/auth'

export const Route = createFileRoute('/_auth/register')({
  beforeLoad: async () => {
    const user = await ensureCurrentUser().catch(() => null)
    if (user) {
      throw redirect({
        to: user.role === 'ADMIN' ? '/admin' : '/dashboard',
      })
    }
  },
  component: RegisterPage,
})

const registerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(1, 'Please enter your full name.')
      .max(150, 'Full name must be 150 characters or fewer.'),
    email: z
      .string()
      .trim()
      .min(1, 'Please enter your email address.')
      .pipe(
        z.email('Please enter a valid email address (e.g. you@example.com).')
      ),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters.')
      .max(128, 'Password must be 128 characters or fewer.'),
    confirmPassword: z.string().min(1, 'Please confirm your password.'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  })

type RegisterFormValues = z.infer<typeof registerSchema>

function RegisterPage() {
  const navigate = useNavigate()
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const form = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
    mode: 'onTouched',
  })

  async function onSubmit(values: RegisterFormValues) {
    setErrorMessage(null)
    try {
      const user = await registerUser({
        fullName: values.fullName,
        email: values.email,
        password: values.password,
      })
      if (getAuthState().initialized && getAuthState().user) {
        toast.success('Account created! Welcome to ServiceHub.')
        void navigate({
          to: user.role === 'ADMIN' ? '/admin' : '/dashboard',
          replace: true,
        })
      } else {
        toast.success('Account created! Please sign in to continue.')
        void navigate({ to: '/login', replace: true })
      }
    } catch (error) {
      applyApiFormErrors(error, form.setError, {
        full_name: 'fullName',
        email: 'email',
        password: 'password',
      })
      setErrorMessage(
        getApiErrorMessage(error, 'Registration failed. Please try again.')
      )
    }
  }

  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-background px-4 py-10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,color-mix(in_oklch,var(--primary)_14%,transparent),transparent_65%)]"
      />

      <Card className="relative w-full max-w-md border-primary/15 shadow-lg shadow-primary/5 [--card-spacing:--spacing(6)]">
        <CardHeader className="justify-items-center text-center">
          <CardTitle className="text-2xl font-semibold tracking-tight">
            <h1 id="register-heading">Create an account</h1>
          </CardTitle>
          <CardDescription>
            Join ServiceHub to get started
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form
            method="POST"
            onSubmit={form.handleSubmit(onSubmit)}
            noValidate
            aria-labelledby="register-heading"
          >
            <FieldGroup>
              {errorMessage && (
                <Alert variant="destructive">
                  <AlertCircle aria-hidden="true" />
                  <AlertTitle>Registration failed</AlertTitle>
                  <AlertDescription>{errorMessage}</AlertDescription>
                </Alert>
              )}

              <Controller
                name="fullName"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="fullName">Full name</FieldLabel>
                    <InputGroup className="h-11">
                      <InputGroupAddon align="inline-start">
                        <User aria-hidden="true" />
                      </InputGroupAddon>
                      <InputGroupInput
                        {...field}
                        id="fullName"
                        type="text"
                        autoComplete="name"
                        enterKeyHint="next"
                        placeholder="Jane Doe"
                        required
                        aria-invalid={fieldState.invalid}
                        aria-describedby={
                          fieldState.invalid ? 'fullName-error' : undefined
                        }
                        onChange={(e) => {
                          setErrorMessage(null)
                          field.onChange(e)
                        }}
                      />
                    </InputGroup>
                    {fieldState.invalid && (
                      <FieldError
                        id="fullName-error"
                        errors={[fieldState.error]}
                      />
                    )}
                  </Field>
                )}
              />

              <Controller
                name="email"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="email">Email address</FieldLabel>
                    <InputGroup className="h-11">
                      <InputGroupAddon align="inline-start">
                        <Mail aria-hidden="true" />
                      </InputGroupAddon>
                      <InputGroupInput
                        {...field}
                        id="email"
                        type="email"
                        autoComplete="username"
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck={false}
                        enterKeyHint="next"
                        placeholder="you@example.com"
                        required
                        aria-invalid={fieldState.invalid}
                        aria-describedby={
                          fieldState.invalid ? 'email-error' : undefined
                        }
                        onChange={(e) => {
                          setErrorMessage(null)
                          field.onChange(e)
                        }}
                      />
                    </InputGroup>
                    {fieldState.invalid && (
                      <FieldError
                        id="email-error"
                        errors={[fieldState.error]}
                      />
                    )}
                  </Field>
                )}
              />

              <Controller
                name="password"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="password">Password</FieldLabel>
                    <FieldDescription id="password-hint">
                      Must be at least 8 characters.
                    </FieldDescription>
                    <InputGroup className="h-11">
                      <InputGroupAddon align="inline-start">
                        <Lock aria-hidden="true" />
                      </InputGroupAddon>
                      <InputGroupInput
                        {...field}
                        id="password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        enterKeyHint="next"
                        placeholder="Create a password"
                        required
                        aria-invalid={fieldState.invalid}
                        aria-describedby={
                          fieldState.invalid
                            ? 'password-hint password-error'
                            : 'password-hint'
                        }
                        onChange={(e) => {
                          setErrorMessage(null)
                          field.onChange(e)
                          if (
                            form.formState.touchedFields.confirmPassword ||
                            form.formState.isSubmitted
                          ) {
                            void form.trigger('confirmPassword')
                          }
                        }}
                      />
                      <InputGroupAddon align="inline-end">
                        <InputGroupButton
                          type="button"
                          size="icon-sm"
                          variant="ghost"
                          aria-pressed={showPassword}
                          aria-label={
                            showPassword ? 'Hide password' : 'Show password'
                          }
                          onClick={() => setShowPassword((prev) => !prev)}
                        >
                          {showPassword ? (
                            <EyeOff aria-hidden="true" />
                          ) : (
                            <Eye aria-hidden="true" />
                          )}
                        </InputGroupButton>
                      </InputGroupAddon>
                    </InputGroup>
                    {fieldState.invalid && (
                      <FieldError
                        id="password-error"
                        errors={[fieldState.error]}
                      />
                    )}
                  </Field>
                )}
              />

              <Controller
                name="confirmPassword"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="confirmPassword">
                      Confirm password
                    </FieldLabel>
                    <InputGroup className="h-11">
                      <InputGroupAddon align="inline-start">
                        <Lock aria-hidden="true" />
                      </InputGroupAddon>
                      <InputGroupInput
                        {...field}
                        id="confirmPassword"
                        type={showConfirmPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        enterKeyHint="done"
                        placeholder="Re-enter your password"
                        required
                        aria-invalid={fieldState.invalid}
                        aria-describedby={
                          fieldState.invalid
                            ? 'confirmPassword-error'
                            : undefined
                        }
                        onChange={(e) => {
                          setErrorMessage(null)
                          field.onChange(e)
                        }}
                      />
                      <InputGroupAddon align="inline-end">
                        <InputGroupButton
                          type="button"
                          size="icon-sm"
                          variant="ghost"
                          aria-pressed={showConfirmPassword}
                          aria-label={
                            showConfirmPassword
                              ? 'Hide confirm password'
                              : 'Show confirm password'
                          }
                          onClick={() =>
                            setShowConfirmPassword((prev) => !prev)
                          }
                        >
                          {showConfirmPassword ? (
                            <EyeOff aria-hidden="true" />
                          ) : (
                            <Eye aria-hidden="true" />
                          )}
                        </InputGroupButton>
                      </InputGroupAddon>
                    </InputGroup>
                    {fieldState.invalid && (
                      <FieldError
                        id="confirmPassword-error"
                        errors={[fieldState.error]}
                      />
                    )}
                  </Field>
                )}
              />

              <Button
                type="submit"
                size="lg"
                className="mt-1 h-11 w-full font-medium"
                disabled={form.formState.isSubmitting}
              >
                {form.formState.isSubmitting
                  ? 'Creating account...'
                  : 'Create account'}
              </Button>
            </FieldGroup>
          </form>
        </CardContent>

        <CardFooter className="justify-center gap-1.5 text-sm text-muted-foreground">
          <span>Already have an account?</span>
          <Button
            variant="link"
            size="sm"
            className="h-auto p-0 font-semibold"
            nativeButton={false}
            render={<Link to="/login" />}
          >
            Sign in
          </Button>
        </CardFooter>
      </Card>
    </main>
  )
}
