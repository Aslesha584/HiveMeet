import axios from "axios";

const API = "http://localhost:5000/api/ai";

export const generateSummary = async (transcript) => {
  try {
    const response = await axios.post(`${API}/summary`, {
      transcript,
    });

    console.log("AI Response:", response.data);

    return response.data.data;
  } catch (error) {
    console.error("AI Service Error:", error);

    if (error.response) {
      console.log(error.response.data);
    }

    return null;
  }
};