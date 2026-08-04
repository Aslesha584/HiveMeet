import FeatureCard from "../FeatureCard/FeatureCard";

function Features() {

  const features = [
    {
      icon: "🤖",
      title: "AI Meeting Summary",
      description: "Get automatic summaries after every meeting."
    },
    {
      icon: "👥",
      title: "Smart Attendance",
      description: "Track meeting attendance automatically."
    },
    {
      icon: "📊",
      title: "Meeting Analytics",
      description: "View meeting insights and productivity."
    },
    {
      icon: "💼",
      title: "Interview Insights",
      description: "Analyze interview performance using AI."
    },
    {
      icon: "📚",
      title: "Knowledge Base",
      description: "Search previous meetings instantly."
    },
    {
      icon: "✅",
      title: "Action Items",
      description: "Automatically generate meeting tasks."
    }
  ];

  return (

    <section className="py-20 px-10 bg-gray-50">

      <h1 className="text-4xl font-bold text-center mb-12">
        Why Choose HiveMeet?
      </h1>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">

        {features.map((feature, index) => (
          <FeatureCard
            key={index}
            title={feature.title}
            description={feature.description}
            icon={feature.icon}
          />
        ))}

      </div>

    </section>
  );
}

export default Features;