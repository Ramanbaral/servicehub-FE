import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import {
    Link,
    createFileRoute,
    redirect,
    useNavigate,
} from '@tanstack/react-router'
import { AlertCircle, Eye, EyeOff, Lock, Mail } from 'lucide-react'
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
import { ensureCurrentUser, loginUser } from '@/lib/auth'

export const Route = createFileRoute('/_auth/login')({
    beforeLoad: async () => {
        const user = await ensureCurrentUser().catch(() => null)
        if (user) {
            throw redirect({
                to: user.role === 'ADMIN' ? '/admin' : '/dashboard',
            })
        }
    },
    component: LoginPage,
})

const loginSchema = z.object({
    email: z
        .string()
        .trim()
        .min(1, 'Please enter your email address.')
        .pipe(
            z.email('Please enter a valid email address (e.g. you@example.com).')
        ),
    password: z.string().min(1, 'Please enter your password.'),
})

type LoginFormValues = z.infer<typeof loginSchema>

function LoginPage() {
    const navigate = useNavigate()
    const [showPassword, setShowPassword] = useState(false)
    const [errorMessage, setErrorMessage] = useState<string | null>(null)

    const form = useForm<LoginFormValues>({
        resolver: zodResolver(loginSchema),
        defaultValues: {
            email: '',
            password: '',
        },
        mode: 'onTouched',
    })

    async function onSubmit(values: LoginFormValues) {
        setErrorMessage(null)
        try {
            const user = await loginUser(values)
            toast.success(`Welcome back, ${user.fullName}!`)
            void navigate({
                to: user.role === 'ADMIN' ? '/admin' : '/dashboard',
                replace: true,
            })
        } catch (error) {
            applyApiFormErrors(error, form.setError, {
                email: 'email',
                password: 'password',
            })
            setErrorMessage(
                getApiErrorMessage(error, 'Sign in failed. Please try again.')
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
                        <h1 id="login-heading">Welcome back</h1>
                    </CardTitle>
                    <CardDescription>
                        Sign in to your ServiceHub account
                    </CardDescription>
                </CardHeader>

                <CardContent>
                    <form
                        method="POST"
                        onSubmit={form.handleSubmit(onSubmit)}
                        noValidate
                        aria-labelledby="login-heading"
                    >
                        <FieldGroup>
                            {errorMessage && (
                                <Alert variant="destructive">
                                    <AlertCircle aria-hidden="true" />
                                    <AlertTitle>Sign in failed</AlertTitle>
                                    <AlertDescription>{errorMessage}</AlertDescription>
                                </Alert>
                            )}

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
                                        <InputGroup className="h-11">
                                            <InputGroupAddon align="inline-start">
                                                <Lock aria-hidden="true" />
                                            </InputGroupAddon>
                                            <InputGroupInput
                                                {...field}
                                                id="password"
                                                type={showPassword ? 'text' : 'password'}
                                                autoComplete="current-password"
                                                enterKeyHint="done"
                                                placeholder="Enter your password"
                                                required
                                                aria-invalid={fieldState.invalid}
                                                aria-describedby={
                                                    fieldState.invalid ? 'password-error' : undefined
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

                            <Button
                                type="submit"
                                size="lg"
                                className="mt-1 h-11 w-full font-medium"
                                disabled={form.formState.isSubmitting}
                            >
                                {form.formState.isSubmitting ? 'Signing in...' : 'Sign in'}
                            </Button>
                        </FieldGroup>
                    </form>
                </CardContent>

                <CardFooter className="justify-center gap-1.5 text-sm text-muted-foreground">
                    <span>Don&apos;t have an account?</span>
                    <Button
                        variant="link"
                        size="sm"
                        className="h-auto p-0 font-semibold"
                        nativeButton={false}
                        render={<Link to="/register" />}
                    >
                        Register
                    </Button>
                </CardFooter>
            </Card>
        </main>
    )
}
