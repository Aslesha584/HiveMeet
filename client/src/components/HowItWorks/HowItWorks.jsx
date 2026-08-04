function HowItWorks() {

    const steps = [

        {
            number: "01",
            title: "Create a Meeting",
            description: "Schedule a meeting in seconds."
        },

        {
            number: "02",
            title: "Invite Participants",
            description: "Share the meeting link with your team."
        },

        {
            number: "03",
            title: "AI Records & Summarizes",
            description: "HiveMeet automatically generates meeting summaries."
        },

        {
            number: "04",
            title: "Review Action Items",
            description: "Track tasks and meeting insights effortlessly."
        }

    ];

    return (

        <section className="py-24 px-10">

            <h1 className="text-4xl font-bold text-center">
                How HiveMeet Works
            </h1>

            <p className="text-gray-500 text-center mt-4 mb-16">
                Four simple steps to smarter meetings.
            </p>

            <div className="grid md:grid-cols-4 gap-8">

                {steps.map((step, index) => (

                    <div
                        key={index}
                        className="text-center"
                    >

                        <div className="w-16 h-16 mx-auto rounded-full bg-yellow-500 text-white flex items-center justify-center text-2xl font-bold">

                            {step.number}

                        </div>

                        <h2 className="text-xl font-bold mt-6">

                            {step.title}

                        </h2>

                        <p className="text-gray-600 mt-3">

                            {step.description}

                        </p>

                    </div>

                ))}

            </div>

        </section>

    );

}

export default HowItWorks;