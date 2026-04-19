import Hero from "@/components/landing/hero.tsx";
import HowItWorks from "@/components/landing/how-it-works.tsx";

function LandingPage(){
    return (<div className="flex flex-col">
        <Hero />
        <HowItWorks/>
    </div>)
}

export default LandingPage