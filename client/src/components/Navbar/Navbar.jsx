import logo from "../../assets/logo/logo.jpeg";

function Navbar() {
  return (
    <nav className="flex justify-between items-center px-10 py-5 shadow-md">

      <div className="flex items-center gap-3">
        <img
          src={logo}
          alt="HiveMeet Logo"
          className="w-12 h-12"
        />

        <h1 className="text-2xl font-bold bg-gradient-to-r from-yellow-400 to-orange-500 bg-clip-text text-transparent">
    HiveMeet
</h1>
      </div>

      <div className="flex gap-6">
        <button>Login</button>
        <button>Register</button>
      </div>

    </nav>
  );
}

export default Navbar;