import { useTranslation } from "react-i18next";
import type { AppIconType } from "@/types";
import { AppIcon } from "@/components/app-icon.tsx";

interface StepData {
    title: string;
    description: string;
    icon: AppIconType;
}

function Step({ title, description, icon }: StepData) {
    return (
        <div className="flex flex-col items-center text-center">
            <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mb-4">
                <AppIcon icon={icon} className="text-primary w-5 h-5" />
            </div>
            <h3 className="text-xl font-bold mb-2">{title}</h3>
            <p className="text-muted-foreground">{description}</p>
        </div>
    );
}

function HowItWorks() {
    const { t } = useTranslation();

    const steps: StepData[] = [
        {
            title: t("landing.steps.createTitle"),
            description: t("landing.steps.createDesc"),
            icon: { type: "iconify", icon: "mdi:assignment" },
        },
        {
            title: t("landing.steps.inviteTitle"),
            description: t("landing.steps.inviteDesc"),
            icon: { type: "iconify", icon: "mdi:people" },
        },
        {
            title: t("landing.steps.syncTitle"),
            description: t("landing.steps.syncDesc"),
            icon: { type: "iconify", icon: "mdi:sync" },
        },
    ];

    return (
        <section className="pb-12">
            <div className="max-w-5xl mx-auto px-8">
                <h2 className="text-3xl font-bold text-center text-foreground mb-16">{t("landing.howItWorks")}</h2>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
                    {steps.map((step, index) => (
                        <Step key={index} {...step} />
                    ))}
                </div>
            </div>
        </section>
    );
}

export default HowItWorks;
