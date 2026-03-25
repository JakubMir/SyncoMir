import {Button} from "@/components/ui/button.tsx";
import {Card, CardContent, CardFooter, CardHeader, CardTitle} from "@/components/ui/card.tsx";
import {Input} from "@/components/ui/input.tsx";
import {Field, FieldDescription, FieldGroup, FieldLabel, FieldSet} from "@/components/ui/field.tsx";
import {Checkbox} from "@/components/ui/checkbox.tsx";
import * as React from "react";
import {Link} from "react-router-dom";

function AuthPage(){
    const [checkedRemember, setCheckedRemember] = React.useState(false)

    return <section className="flex flex-col flex-1 items-center justify-center px-4 text-center">
        <Card className="w-full max-w-md">
            <CardHeader>
                <CardTitle className="font-semibold text-4xl tracking-tight">
                    Sign in
                </CardTitle>
            </CardHeader>
            <CardContent>
                <FieldSet>
                    <FieldGroup>
                        <Field>
                            <FieldLabel htmlFor="input-field-email">Email</FieldLabel>
                            <Input id="input-field-email" type="email" placeholder="m@example.com" />
                        </Field>
                        <Field>
                            <FieldLabel htmlFor="input-field-password">Password</FieldLabel>
                            <Input id="input-field-password" type="password" placeholder="••••••••" />
                            <FieldDescription>
                                Must be at least 6 characters long.
                            </FieldDescription>
                        </Field>
                        <div className="flex items-center justify-between">
                            <Field orientation="horizontal">
                                {/* TODO implement remember me feature */}
                                <Checkbox id="remember-me-checkbox" name="remember-me-checkbox" className="primary-btn-text"
                                          checked={checkedRemember} onCheckedChange={(checked)=>setCheckedRemember(checked === true)}/>
                                <FieldLabel htmlFor="remember-me-checkbox">Remember me</FieldLabel>
                            </Field>
                            <Button variant="link" asChild className="text-muted-foreground hover:text-foreground">
                                <Link to="#">Forgot password ?</Link>
                            </Button>
                        </div>
                        <Field>
                            <Button className="primary-btn-text">Sign In</Button>
                        </Field>
                    </FieldGroup>
                </FieldSet>
            </CardContent>
            {/* TODO sign up page */}
            <CardFooter className="flex items-center justify-center">
                <p>Don't have an account ? <Link to="#" className="text-foreground underline font-semibold">Sign up</Link></p>
            </CardFooter>
        </Card>
    </section>
}

export default AuthPage