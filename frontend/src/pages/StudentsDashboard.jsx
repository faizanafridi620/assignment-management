import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";

export default function StudentsDashboard() {
  const { user, logout } = useAuth();

  const [assignments, setAssignments] = useState([]);
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [selectedGroupId, setSelectedGroupId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [memberEmail, setMemberEmail] = useState("");
  const [addingMemberTo, setAddingMemberTo] = useState(null);
  const [addingMember, setAddingMember] = useState(false);
  const [groupMembers, setGroupMembers] = useState({});
  const [viewingMembersFor, setViewingMembersFor] = useState(null);
  const [membersLoading, setMembersLoading] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [creatingGroup, setCreatingGroup] = useState(false);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [assignmentResponse, groupResponse] = await Promise.all([
          api.get("/assignments/student"),
          api.get("/groups/my"),
        ]);

        setAssignments(assignmentResponse.data.assignments);

        setGroups(groupResponse.data.groups);
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load dashboard.");
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  const handleAddMember = async (groupId) => {
    if (!memberEmail.trim()) {
      setError("Please enter a student email.");
      return;
    }

    setAddingMember(true);
    setError("");

    try {
      await api.post(`/groups/${groupId}/members`, {
        email: memberEmail.trim(),
      });

      setMemberEmail("");
      setAddingMemberTo(null);

      alert("Student added successfully!");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to add group member.");
    } finally {
      setAddingMember(false);
    }
  };

  const handleViewMembers = async (groupId) => {
    if (viewingMembersFor === groupId) {
      setViewingMembersFor(null);
      return;
    }

    setMembersLoading(true);
    setError("");

    try {
      const response = await api.get(`/groups/${groupId}/members`);

      setGroupMembers((prev) => ({
        ...prev,
        [groupId]: response.data.members,
      }));

      setViewingMembersFor(groupId);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to fetch group members.");
    } finally {
      setMembersLoading(false);
    }
  };

  const handleCreateGroup = async (e) => {
    e.preventDefault();

    if (!groupName.trim()) {
      setError("Please enter a group name.");
      return;
    }

    setCreatingGroup(true);
    setError("");

    try {
      const response = await api.post("/groups", {
        name: groupName.trim(),
      });

      // Refresh the student's groups
      const groupResponse = await api.get("/groups/my");
      setGroups(groupResponse.data.groups);

      setGroupName("");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create group.");
    } finally {
      setCreatingGroup(false);
    }
  };

  const handleConfirm = async () => {
    if (!selectedAssignment || !selectedGroupId) return;

    setSubmitting(true);
    setError("");

    try {
      await api.post(`/assignments/${selectedAssignment.id}/confirm`, {
        groupId: selectedGroupId,
      });

      const [assignmentResponse, groupResponse] = await Promise.all([
        api.get("/assignments/student"),
        api.get("/groups/my"),
      ]);

      setAssignments(assignmentResponse.data.assignments);
      setGroups(groupResponse.data.groups);

      setSelectedAssignment(null);
      setSelectedGroupId("");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to confirm submission.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="p-8">Loading dashboard...</div>;
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b px-6 py-4 flex justify-between items-center">
        <h1 className="text-xl font-bold text-blue-600">
          ASSIGNMENT MANAGEMENT SYSTEM
        </h1>

        <div className="flex items-center gap-4">
          <span className="text-sm text-slate-600">{user.name}</span>

          <button
            onClick={logout}
            className="bg-red-500 text-white px-4 py-2 rounded-lg"
          >
            Logout
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-6">
        <h2 className="text-2xl font-bold text-slate-800">Student Dashboard</h2>

        <p className="text-slate-500 mt-1 mb-6">
          Manage your groups and assignments.
        </p>

        {error && (
          <p className="bg-red-100 text-red-700 p-3 rounded-lg mb-4">{error}</p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
          <div className="bg-white rounded-xl p-5 border">
            <p className="text-slate-500 text-sm">My Groups</p>
            <p className="text-3xl font-bold mt-2">{groups.length}</p>
          </div>

          <div className="bg-white rounded-xl p-5 border">
            <p className="text-slate-500 text-sm">Assigned Tasks</p>
            <p className="text-3xl font-bold mt-2">{assignments.length}</p>
          </div>
        </div>

        <section className="mb-8">
          <h3 className="text-lg font-semibold mb-4">My Groups</h3>

          <form
            onSubmit={handleCreateGroup}
            className="bg-white border rounded-xl p-4 mb-5"
          >
            <h4 className="font-semibold mb-3">Create a New Group</h4>

            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                placeholder="Enter group name"
                className="flex-1 border rounded-lg p-3 text-sm outline-none focus:border-blue-500"
                required
              />

              <button
                type="submit"
                disabled={creatingGroup || !groupName.trim()}
                className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-3 rounded-lg text-sm disabled:opacity-50"
              >
                {creatingGroup ? "Creating..." : "+ Create Group"}
              </button>
            </div>
          </form>

          {groups.length === 0 ? (
            <p className="text-slate-500">You haven't joined any groups yet.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {groups.map((group) => (
                <div key={group.id} className="bg-white border rounded-xl p-4">
                  <h4 className="font-semibold text-lg">{group.name}</h4>

                  <div className="flex flex-wrap gap-3 mt-4">
                    <button
                      onClick={() => handleViewMembers(group.id)}
                      disabled={membersLoading}
                      className="text-sm text-blue-600 font-medium hover:underline"
                    >
                      {viewingMembersFor === group.id
                        ? "Hide Members"
                        : "View Members"}
                    </button>

                    {group.created_by === user.id && (
                      <button
                        onClick={() => setAddingMemberTo(group.id)}
                        className="text-sm text-green-600 font-medium hover:underline"
                      >
                        + Add Member
                      </button>
                    )}
                  </div>

                  {/* Add Member Form */}
                  {addingMemberTo === group.id && (
                    <div className="mt-4 space-y-2">
                      <input
                        type="email"
                        value={memberEmail}
                        onChange={(e) => setMemberEmail(e.target.value)}
                        placeholder="Enter student email"
                        className="w-full border rounded-lg p-2 text-sm"
                      />

                      <div className="flex gap-2">
                        <button
                          onClick={() => handleAddMember(group.id)}
                          disabled={addingMember}
                          className="bg-blue-600 text-white px-3 py-2 rounded-lg text-sm"
                        >
                          {addingMember ? "Adding..." : "Add Member"}
                        </button>

                        <button
                          onClick={() => {
                            setAddingMemberTo(null);
                            setMemberEmail("");
                          }}
                          className="border px-3 py-2 rounded-lg text-sm"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Group Members */}
                  {viewingMembersFor === group.id && (
                    <div className="mt-4 border-t pt-3">
                      <h5 className="font-medium text-sm mb-3">
                        Group Members
                      </h5>

                      {membersLoading ? (
                        <p className="text-sm text-slate-500">
                          Loading members...
                        </p>
                      ) : (
                        <div className="space-y-3">
                          {(groupMembers[group.id] || []).map((member) => (
                            <div
                              key={member.id}
                              className="bg-slate-50 rounded-lg p-3"
                            >
                              <p className="font-medium text-sm">
                                {member.name}
                              </p>

                              <p className="text-xs text-slate-500 mt-1">
                                {member.email}
                              </p>
                            </div>
                          ))}

                          {(groupMembers[group.id] || []).length === 0 && (
                            <p className="text-sm text-slate-500">
                              No members found.
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        <section>
          <h3 className="text-lg font-semibold mb-4">My Assignments</h3>

          {assignments.length === 0 ? (
            <p className="text-slate-500">No assignments available.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {assignments.map((assignment) => {
                const availableGroups = groups.filter((group) =>
                  assignment.group_ids?.includes(group.id),
                );

                const confirmedGroupIds = assignment.confirmed_group_ids || [];
                const isConfirmed = availableGroups.every((group) =>
                  confirmedGroupIds.includes(group.id),
                );

                return (
                  <div
                    key={assignment.id}
                    className="bg-white border rounded-xl p-5"
                  >
                    <div className="flex justify-between items-start gap-3">
                      <h4 className="font-semibold text-lg">
                        {assignment.title}
                      </h4>

                      <div className="flex flex-wrap gap-2">
                        <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full">
                          {assignment.assignment_scope === "ALL_STUDENTS"
                            ? "All Students"
                            : "Selected Groups"}
                        </span>

                        <span
                          className={`rounded-full px-3 py-1 text-xs font-medium ${
                            isConfirmed
                              ? "bg-green-100 text-green-700"
                              : "bg-yellow-100 text-yellow-700"
                          }`}
                        >
                          {isConfirmed ? "Submitted" : "Pending"}
                        </span>
                      </div>
                    </div>

                    <p className="text-sm text-slate-600 mt-3">
                      {assignment.description}
                    </p>

                    <p className="text-sm text-slate-500 mt-3">
                      Due: {new Date(assignment.due_date).toLocaleString()}
                    </p>

                    <a
                      href={assignment.one_drive_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-block text-blue-600 text-sm font-medium mt-4 hover:underline"
                    >
                      Open OneDrive Submission →
                    </a>

                    <div className="mt-5">
                      {availableGroups.length === 0 ? (
                        <p className="text-sm text-amber-600">
                          Join a group to confirm submission.
                        </p>
                      ) : (
                        <button
                          onClick={() => {
                            setSelectedAssignment(assignment);
                            setSelectedGroupId(
                              availableGroups.find(
                                (group) =>
                                  !confirmedGroupIds.includes(group.id),
                              )?.id || "",
                            );
                          }}
                          disabled={isConfirmed}
                          className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-green-600 text-white py-2 rounded-lg"
                        >
                          {isConfirmed
                            ? "Submission Confirmed"
                            : "I Have Submitted"}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {selectedAssignment && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl p-6 max-w-md w-full">
            <h3 className="text-xl font-bold">Confirm Submission</h3>

            <p className="text-slate-600 mt-3">
              Have you submitted "{selectedAssignment.title}"? Please confirm
              that you have completed your submission.
            </p>

            {groups.filter((group) =>
              selectedAssignment.group_ids?.includes(group.id),
            ).length > 1 && (
              <div className="mt-4">
                <label className="block text-sm font-medium mb-2">
                  Select your group
                </label>

                <select
                  value={selectedGroupId}
                  onChange={(e) => setSelectedGroupId(e.target.value)}
                  className="w-full border rounded-lg p-2"
                >
                  {groups
                    .filter((group) =>
                      selectedAssignment.group_ids?.includes(group.id),
                    )
                    .map((group) => (
                      <option key={group.id} value={group.id}>
                        {group.name}
                      </option>
                    ))}
                </select>
              </div>
            )}

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => {
                  setSelectedAssignment(null);
                  setSelectedGroupId("");
                }}
                className="flex-1 border rounded-lg py-2"
              >
                Cancel
              </button>

              <button
                onClick={handleConfirm}
                disabled={submitting || !selectedGroupId}
                className="flex-1 bg-blue-600 text-white rounded-lg py-2 disabled:opacity-50"
              >
                {submitting ? "Confirming..." : "Yes, Confirm"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
