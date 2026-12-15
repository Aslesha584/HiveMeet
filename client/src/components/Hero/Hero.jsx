import { useNavigate } from "react-router-dom";

function Hero() {
  const navigate = useNavigate();

  const handleGetStarted = () => {
    const name = localStorage.getItem("name");
    const email = localStorage.getItem("email");

    if (name && email) {
      navigate("/dashboard");
    } else {
      navigate("/profile");
    }
  };

  return (
    <section className="min-h-screen flex items-center justify-center bg-white">

      <div className="text-center max-w-3xl">

        <p className="text-yellow-600 font-semibold text-lg">
          AI Powered Meeting Platform
        </p>

        <h1 className="text-6xl font-extrabold mt-4">
          Smarter Meetings.
          <br />
          Better Decisions.
        </h1>

        <p className="text-gray-600 text-xl mt-6 leading-8">
          HiveMeet helps teams manage meetings with AI summaries,
          attendance tracking, interview insights, action items,
          and a searchable knowledge base.
        </p>

        <div className="mt-10 flex justify-center gap-5">

          <button
            onClick={handleGetStarted}
            className="bg-gradient-to-r from-yellow-500 to-orange-500 text-white px-8 py-4 rounded-xl font-semibold shadow-lg hover:scale-105 transition duration-300"
          >
            Get Started
          </button>

          <button
            onClick={()=>document.getElementById("features")?.scrollIntoView({behavior:"smooth"})}
            className="border-2 border-yellow-500 text-yellow-600 px-8 py-4 rounded-xl font-semibold hover:bg-yellow-50 transition duration-300"
          >
            Learn More
          </button>

        </div>

      </div>

    </section>
  );
}

export default Hero;