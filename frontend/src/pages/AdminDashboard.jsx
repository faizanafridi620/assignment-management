import { useEffect, useState } from "react";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

export default function AdminDashboard() {
  const { user, logout } = useAuth();

  const [assignments, setAssignments] = useState([]);
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [submissionData, setSubmissionData] = useState(null);
  const [trackingLoading, setTrackingLoading] = useState(false);

  const [form, setForm] = useState({
    title: "",
    description: "",
    dueDate: "",
    oneDriveLink: "",
    assignmentScope: "ALL_STUDENTS",
    groupIds: [],
  });

  const fetchData = async () => {
    try {
      setLoading(true);

      const [assignmentRes, groupRes] = await Promise.all([
        api.get("/assignments"),
        api.get("/groups"),
      ]);

      setAssignments(assignmentRes.data.assignments);
      setGroups(groupRes.data.groups);
    } catch (error) {
      setError(error.response?.data?.message || "Failed to load dashboard.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleGroupChange = (groupId) => {
    setForm((prev) => ({
      ...prev,
      groupIds: prev.groupIds.includes(groupId)
        ? prev.groupIds.filter((id) => id !== groupId)
        : [...prev.groupIds, groupId],
    }));
  };

  const handleViewSubmissions = async (assignment) => {
    setSelectedAssignment(assignment);
    setSubmissionData(null);
    setTrackingLoading(true);
    setError("");

    try {
      const response = await api.get(
        `/assignments/${assignment.id}/submissions`,
      );

      setSubmissionData(response.data);
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to fetch submission details.",
      );
    } finally {
      setTrackingLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (
      form.assignmentScope === "SELECTED_GROUPS" &&
      form.groupIds.length === 0
    ) {
      setError("Please select at least one group.");
      return;
    }

    try {
      setSubmitting(true);

      await api.post("/assignments", form);

      setForm({
        title: "",
        description: "",
        dueDate: "",
        oneDriveLink: "",
        assignmentScope: "ALL_STUDENTS",
        groupIds: [],
      });

      await fetchData();
    } catch (error) {
      setError(error.response?.data?.message || "Failed to create assignment.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center">Loading dashboard...</div>;
  }

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="flex items-center justify-between bg-white px-6 py-4 shadow-sm">
        <h1 className="text-xl font-bold text-indigo-600">ASSESSMENT ADMIN</h1>

        <div className="flex items-center gap-4">
          <span className="text-sm text-slate-600">{user?.name}</span>
          <button
            onClick={logout}
            className="rounded-lg bg-red-500 px-4 py-2 text-sm text-white hover:bg-red-600"
          >
            Logout
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-8 p-6">
        <section>
          <h2 className="text-2xl font-bold text-slate-800">Admin Dashboard</h2>
          <p className="mt-1 text-slate-500">
            Create and manage student assignments.
          </p>
        </section>

        {error && (
          <p className="rounded-lg bg-red-100 p-3 text-sm text-red-700">
            {error}
          </p>
        )}

        <section className="rounded-xl bg-white p-6 shadow-sm">
          <h3 className="mb-5 text-lg font-semibold">Create Assignment</h3>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium">
                Assignment Title
              </label>
              <input
                name="title"
                value={form.title}
                onChange={handleChange}
                required
                className="w-full rounded-lg border border-slate-300 p-3 outline-none focus:border-indigo-500"
                placeholder="Enter assignment title"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Description
              </label>
              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                required
                rows="3"
                className="w-full rounded-lg border border-slate-300 p-3 outline-none focus:border-indigo-500"
                placeholder="Assignment details"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium">
                  Due Date
                </label>
                <input
                  type="date"
                  name="dueDate"
                  value={form.dueDate}
                  onChange={handleChange}
                  required
                  className="w-full rounded-lg border border-slate-300 p-3"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">
                  OneDrive Link
                </label>
                <input
                  type="url"
                  name="oneDriveLink"
                  value={form.oneDriveLink}
                  onChange={handleChange}
                  required
                  className="w-full rounded-lg border border-slate-300 p-3"
                  placeholder="https://..."
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Assign To
              </label>
              <select
                name="assignmentScope"
                value={form.assignmentScope}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    assignmentScope: e.target.value,
                    groupIds: [],
                  }))
                }
                className="w-full rounded-lg border border-slate-300 p-3"
              >
                <option value="ALL_STUDENTS">All Students</option>
                <option value="SELECTED_GROUPS">Selected Groups</option>
              </select>
            </div>

            {form.assignmentScope === "SELECTED_GROUPS" && (
              <div className="space-y-2 rounded-lg border border-slate-200 p-4">
                <p className="text-sm font-medium">Select Groups</p>

                {groups.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    No groups have been created yet.
                  </p>
                ) : (
                  groups.map((group) => (
                    <label
                      key={group.id}
                      className="flex items-center gap-3 text-sm"
                    >
                      <input
                        type="checkbox"
                        checked={form.groupIds.includes(group.id)}
                        onChange={() => handleGroupChange(group.id)}
                      />
                      {group.name} ({group.member_count} members)
                    </label>
                  ))
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-indigo-600 px-5 py-3 font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {submitting ? "Creating..." : "Create Assignment"}
            </button>
          </form>
        </section>

        <section className="rounded-xl bg-white p-6 shadow-sm">
          <h3 className="mb-4 text-lg font-semibold">
            Existing Assignments ({assignments.length})
          </h3>

          {assignments.length === 0 ? (
            <p className="text-sm text-slate-500">
              No assignments created yet.
            </p>
          ) : (
            <div className="space-y-3">
              {assignments.map((assignment) => (
                <div
                  key={assignment.id}
                  className="rounded-lg border border-slate-200 p-4"
                >
                  <h4 className="font-semibold text-slate-800">
                    {assignment.title}
                  </h4>

                  <p className="mt-1 text-sm text-slate-500">
                    Due: {new Date(assignment.due_date).toLocaleDateString()}
                  </p>

                  <button
                    onClick={() => handleViewSubmissions(assignment)}
                    className="mt-4 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
                  >
                    Track Submissions
                  </button>

                  <div className="mt-2 flex flex-wrap gap-2 text-xs">
                    <span className="rounded-full bg-indigo-100 px-3 py-1 text-indigo-700">
                      {assignment.assignment_scope === "ALL_STUDENTS"
                        ? "All Students"
                        : "Selected Groups"}
                    </span>

                    {assignment.assignment_scope === "SELECTED_GROUPS" && (
                      <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-600">
                        {assignment.assigned_groups} groups
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {selectedAssignment && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="max-h-[85vh] w-full max-w-3xl overflow-y-auto rounded-xl bg-white p-6">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-xl font-bold">Submission Tracking</h3>
                  <p className="mt-1 text-sm text-slate-500">
                    {selectedAssignment.title}
                  </p>
                </div>

                <button
                  onClick={() => {
                    setSelectedAssignment(null);
                    setSubmissionData(null);
                  }}
                  className="rounded-lg border px-3 py-2 text-sm"
                >
                  Close
                </button>
              </div>

              {trackingLoading ? (
                <p className="py-8 text-center text-slate-500">
                  Loading submission details...
                </p>
              ) : submissionData ? (
                <>
                  <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="rounded-lg bg-slate-100 p-4">
                      <p className="text-sm text-slate-500">Total Students</p>
                      <p className="mt-1 text-2xl font-bold">
                        {submissionData.summary.totalStudents}
                      </p>
                    </div>

                    <div className="rounded-lg bg-green-50 p-4">
                      <p className="text-sm text-green-700">Submitted</p>
                      <p className="mt-1 text-2xl font-bold text-green-700">
                        {submissionData.summary.submitted}
                      </p>
                    </div>

                    <div className="rounded-lg bg-yellow-50 p-4">
                      <p className="text-sm text-yellow-700">Pending</p>
                      <p className="mt-1 text-2xl font-bold text-yellow-700">
                        {submissionData.summary.pending}
                      </p>
                    </div>
                  </div>

                  <div className="mt-6 overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-slate-100">
                        <tr>
                          <th className="p-3">Group</th>
                          <th className="p-3">Student</th>
                          <th className="p-3">Email</th>
                          <th className="p-3">Status</th>
                        </tr>
                      </thead>

                      <tbody>
                        {submissionData.submissions.map((item) => (
                          <tr
                            key={`${item.group_id}-${item.student_id}`}
                            className="border-b"
                          >
                            <td className="p-3">{item.group_name}</td>

                            <td className="p-3">{item.student_name}</td>

                            <td className="p-3">{item.student_email}</td>

                            <td className="p-3">
                              <span
                                className={`rounded-full px-2 py-1 text-xs font-medium ${
                                  item.is_confirmed
                                    ? "bg-green-100 text-green-700"
                                    : "bg-yellow-100 text-yellow-700"
                                }`}
                              >
                                {item.is_confirmed ? "Submitted" : "Pending"}
                              </span>
                            </td>
                          </tr>
                        ))}

                        {submissionData.submissions.length === 0 && (
                          <tr>
                            <td
                              colSpan="4"
                              className="p-5 text-center text-slate-500"
                            >
                              No group members found.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </>
              ) : (
                <p className="py-8 text-center text-slate-500">
                  Submission details are unavailable.
                </p>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
