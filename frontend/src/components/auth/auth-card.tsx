import React from "react";
import {Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle} from "@/components/ui/card";

interface AuthCardProps {
    title: string;
    description?: string | null;
    children: React.ReactNode;
    footer?: React.ReactNode;
}

function AuthCard({title, description, children, footer}: AuthCardProps){
    return (
        <section className="flex flex-col flex-1 items-center justify-center px-4 text-center">
            <Card className="w-full max-w-md shadow-lg">
                <CardHeader>
                    <CardTitle className="font-semibold text-4xl tracking-tight">
                        {title}
                    </CardTitle>
                    {description && <CardDescription className="font-semibold text-md mt-1 truncate">{description}</CardDescription>}
                </CardHeader>
                <CardContent>{children}</CardContent>
                {footer && <CardFooter className="flex items-center justify-center">{footer}</CardFooter>}
            </Card>
        </section>
    );
}

export default AuthCard;