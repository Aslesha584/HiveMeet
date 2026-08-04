import { useState } from "react";
import { useNavigate } from "react-router-dom";

function ProfileSetup() {
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");

  const handleContinue = () => {
    if (!name || !email) {
      alert("Please enter Name and Email");
      return;
    }

    localStorage.setItem("name", name);
    localStorage.setItem("email", email);

    navigate("/dashboard");
  };

  return (
    <div className="h-screen flex justify-center items-center bg-gray-100">
      <div className="bg-white p-8 rounded-xl shadow-xl w-96">

        <h1 className="text-3xl font-bold mb-6 text-center">
          Welcome to HiveMeet 🐝
        </h1>

        <input
          className="border w-full p-3 rounded mb-4"
          placeholder="Your Name"
          value={name}
          onChange={(e)=>setName(e.target.value)}
        />

        <input
          className="border w-full p-3 rounded mb-6"
          placeholder="Email"
          value={email}
          onChange={(e)=>setEmail(e.target.value)}
        />

        <button
          onClick={handleContinue}
          className="bg-amber-500 hover:bg-amber-600 text-white w-full p-3 rounded-lg"
        >
          Continue
        </button>

      </div>
    </div>
  );
}

export default ProfileSetup;