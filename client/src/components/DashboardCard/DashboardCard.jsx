function DashboardCard({ title, description, button }) {
  return (
    <div className="bg-white rounded-2xl shadow-md p-6 hover:shadow-xl transition">

      <h2 className="text-xl font-bold mb-3">
        {title}
      </h2>

      <p className="text-gray-500 mb-6">
        {description}
      </p>

      <button className="bg-amber-500 hover:bg-amber-600 text-white px-5 py-2 rounded-lg">
        {button}
      </button>

    </div>
  );
}

export default DashboardCard;