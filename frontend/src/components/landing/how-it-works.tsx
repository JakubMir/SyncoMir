import AssignmentIcon from "@mui/icons-material/Assignment";
import PeopleIcon from "@mui/icons-material/People";
import SyncIcon from "@mui/icons-material/Sync";
import type {SvgIconProps} from "@mui/material";

interface StepData {
    title: string;
    description: string;
    icon: React.ElementType<SvgIconProps>;
}

function Step({title, description, icon: Icon}: StepData){
    return <div className="flex flex-col items-center text-center">
        <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mb-4">
            <Icon className="text-primary" />
        </div>
        <h3 className="text-xl font-bold mb-2">{title}</h3>
        <p className="text-muted-foreground">{description}</p>
    </div>
}

function HowItWorks(){
    const steps: StepData[] = [
        {
            title: "Create",
            description: "Set up your workspace in seconds. It's your digital home base.",
            icon: AssignmentIcon
        },
        {
            title: "Invite",
            description: "Add family members or roommates with a simple link.",
            icon: PeopleIcon
        },
        {
            title: "Sync",
            description: "Everything stays updated in real-time for everyone.",
            icon: SyncIcon
        }
    ];
    return <section id="how-it-works" className="pb-24">
        <div className="max-w-5xl mx-auto px-8">
            <h2 className="text-3xl font-bold text-center text-foreground mb-16">How it works</h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
                {steps.map((step, index)=> (
                    <Step key={index} {...step} />
                ))}
            </div>
        </div>
    </section>
}

export default HowItWorks