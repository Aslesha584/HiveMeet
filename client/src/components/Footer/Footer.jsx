import logo from "../../assets/logo/logo.jpeg";

function Footer() {
  return (
    <footer className="py-16">

      <div className="max-w-6xl mx-auto text-center">

        <img
          src={logo}
          alt="HiveMeet Logo"
          className="w-20 h-auto mx-auto"
        />

        <h2 className="text-5xl font-bold mt-4 text-amber-600">
          HiveMeet
        </h2>

        <p className="text-xl text-gray-500 mt-4">
          Smarter meetings powered by AI.
        </p>

        <div className="flex justify-center gap-14 mt-8">

          <a href="#" className="text-gray-600 hover:text-amber-500 hover:scale-110 transition-all duration-300">
            Home
          </a>

          <a href="#features" className="text-gray-600 hover:text-amber-500 hover:scale-110 transition-all duration-300">
            Features
          </a>

          <a href="#" className="text-gray-600 hover:text-amber-500 hover:scale-110 transition-all duration-300">
            Back to top
          </a>

        </div>

        <hr className="my-10 border-gray-200" />

        <p className="text-gray-400 text-sm">
          © 2026 HiveMeet • Made with 💛
        </p>

      </div>

    </footer>
  );
}

export default Footer;