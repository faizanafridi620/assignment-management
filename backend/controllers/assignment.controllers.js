import pool from "../config/db.js";

export const createAssignment = async (req, res) => {
  const client = await pool.connect();

  try {
    const {
      title,
      description,
      dueDate,
      oneDriveLink,
      assignmentScope,
      groupIds,
    } = req.body;

    const adminId = req.user.id;

    if (
      !title?.trim() ||
      !description?.trim() ||
      !dueDate ||
      !oneDriveLink?.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Title, description, due date and OneDrive link are required.",
      });
    }

    if (!["ALL_STUDENTS", "SELECTED_GROUPS"].includes(assignmentScope)) {
      return res.status(400).json({
        success: false,
        message: "Invalid assignment scope.",
      });
    }

    if (assignmentScope === "SELECTED_GROUPS") {
      if (!Array.isArray(groupIds) || groupIds.length === 0) {
        return res.status(400).json({
          success: false,
          message: "Please select at least one group.",
        });
      }
    }

    if (Number.isNaN(Date.parse(dueDate))) {
      return res.status(400).json({
        success: false,
        message: "Invalid due date.",
      });
    }

    await client.query("Begin");

    const assignmentResult = await client.query(
      `Insert into assignments
             (title, description, due_date, one_drive_link, assignment_scope, created_by)
             Values ($1, $2, $3, $4, $5, $6)
             Returning *`,
      [
        title.trim(),
        description.trim(),
        dueDate,
        oneDriveLink.trim(),
        assignmentScope,
        adminId,
      ],
    );

    const assignment = assignmentResult.rows[0];

    if (assignmentScope === "SELECTED_GROUPS") {
      const uniqueGroupIds = [...new Set(groupIds)];

      const groupResult = await client.query(
        `Select id from groups where id = ANY($1::uuid[])`,
        [uniqueGroupIds],
      );

      if (groupResult.rows.length !== uniqueGroupIds.length) {
        await client.query("Rollback");

        return res.status(404).json({
          success: false,
          message: "One or more selected groups were not found.",
        });
      }

      for (const groupId of uniqueGroupIds) {
        await client.query(
          `Insert into assignment_groups (assignment_id, group_id)
                     Values ($1, $2)`,
          [assignment.id, groupId],
        );
      }
    }

    await client.query("Commit");

    return res.status(201).json({
      success: true,
      message: "Assignment created successfully.",
      assignment,
    });
  } catch (error) {
    await client.query("Rollback");

    console.error("Create assignment error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to create assignment.",
    });
  } finally {
    client.release();
  }
};

export const getStudentAssignments = async (req, res) => {
  try {
    const studentId = req.user.id;

    const result = await pool.query(
      `SELECT DISTINCT
                a.id,
                a.title,
                a.description,
                a.due_date,
                a.one_drive_link,
                a.assignment_scope,
                a.created_at,

                CASE
                    WHEN a.assignment_scope = 'ALL_STUDENTS' THEN
                        ARRAY(
                            SELECT gm2.group_id
                            FROM group_members gm2
                            WHERE gm2.student_id = $1
                        )
                    ELSE
                        ARRAY(
                            SELECT ag2.group_id
                            FROM assignment_groups ag2
                            JOIN group_members gm2
                                ON gm2.group_id = ag2.group_id
                            WHERE ag2.assignment_id = a.id
                              AND gm2.student_id = $1
                        )
                END AS group_ids,

                ARRAY(
                    SELECT sc.group_id
                    FROM submission_confirmations sc
                    WHERE sc.assignment_id = a.id
                      AND sc.student_id = $1
                      AND sc.is_confirmed = TRUE
                ) AS confirmed_group_ids

            FROM assignments a

            LEFT JOIN assignment_groups ag
                ON a.id = ag.assignment_id

            LEFT JOIN group_members gm
                ON ag.group_id = gm.group_id

            WHERE
                a.assignment_scope = 'ALL_STUDENTS'
                OR (
                    a.assignment_scope = 'SELECTED_GROUPS'
                    AND gm.student_id = $1
                )

            ORDER BY a.due_date ASC`,
      [studentId],
    );

    return res.status(200).json({
      success: true,
      count: result.rows.length,
      assignments: result.rows,
    });
  } catch (error) {
    console.error("Get student assignments error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch assignments.",
    });
  }
};

export const confirmAssignmentSubmission = async (req, res) => {
  try {
    const { assignmentId } = req.params;
    const { groupId } = req.body;
    const studentId = req.user.id;

    if (!groupId) {
      return res.status(400).json({
        success: false,
        message: "Group ID is required.",
      });
    }

    const assignmentResult = await pool.query(
      `Select id, assignment_scope
             from assignments
             where id = $1`,
      [assignmentId],
    );

    if (assignmentResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Assignment not found.",
      });
    }

    const assignment = assignmentResult.rows[0];

    const membershipResult = await pool.query(
      `Select id
             from group_members
             where group_id = $1 and student_id = $2`,
      [groupId, studentId],
    );

    if (membershipResult.rows.length === 0) {
      return res.status(403).json({
        success: false,
        message: "You are not a member of this group.",
      });
    }

    if (assignment.assignment_scope === "SELECTED_GROUPS") {
      const assignmentGroupResult = await pool.query(
        `Select id
                 from assignment_groups
                 where assignment_id = $1 and group_id = $2`,
        [assignmentId, groupId],
      );

      if (assignmentGroupResult.rows.length === 0) {
        return res.status(403).json({
          success: false,
          message: "This assignment is not assigned to your group.",
        });
      }
    }

    const result = await pool.query(
      `Insert into submission_confirmations
                (assignment_id, group_id, student_id, is_confirmed, confirmed_at)
             Values ($1, $2, $3, TRUE, CURRENT_TIMESTAMP)
             On Conflict (assignment_id, group_id, student_id)
             Do Update SET
                is_confirmed = TRUE,
                confirmed_at = CURRENT_TIMESTAMP
             Returning *`,
      [assignmentId, groupId, studentId],
    );

    return res.status(200).json({
      success: true,
      message: "Assignment submission confirmed successfully.",
      confirmation: result.rows[0],
    });
  } catch (error) {
    console.error("Confirm submission error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to confirm assignment submission.",
    });
  }
};

export const getAllAssignments = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
                a.id,
                a.title,
                a.description,
                a.due_date,
                a.one_drive_link,
                a.assignment_scope,
                a.created_at,
                COUNT(DISTINCT ag.group_id)::int AS assigned_groups
             FROM assignments a
             LEFT JOIN assignment_groups ag
                ON a.id = ag.assignment_id
             GROUP BY a.id
             ORDER BY a.created_at DESC`,
    );

    return res.status(200).json({
      success: true,
      assignments: result.rows,
    });
  } catch (error) {
    console.error("Get all assignments error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch assignments.",
    });
  }
};



export const getAssignmentSubmissions = async (req, res) => {
    try {
        const { assignmentId } = req.params;

        const assignmentResult = await pool.query(
            `SELECT id, title, assignment_scope
             FROM assignments
             WHERE id = $1`,
            [assignmentId]
        );

        if (assignmentResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Assignment not found."
            });
        }

        const result = await pool.query(
            `SELECT
                g.id AS group_id,
                g.name AS group_name,
                u.id AS student_id,
                u.name AS student_name,
                u.email AS student_email,
                COALESCE(sc.is_confirmed, FALSE) AS is_confirmed,
                sc.confirmed_at

             FROM assignments a

             JOIN groups g ON (
                a.assignment_scope = 'ALL_STUDENTS'
                OR EXISTS (
                    SELECT 1
                    FROM assignment_groups ag
                    WHERE ag.assignment_id = a.id
                      AND ag.group_id = g.id
                )
             )

             JOIN group_members gm
                ON gm.group_id = g.id

             JOIN users u
                ON u.id = gm.student_id

             LEFT JOIN submission_confirmations sc
                ON sc.assignment_id = a.id
                AND sc.group_id = g.id
                AND sc.student_id = u.id
                AND sc.is_confirmed = TRUE

             WHERE a.id = $1

             ORDER BY g.name, u.name`,
            [assignmentId]
        );

        const submissions = result.rows;

        const totalStudents = submissions.length;
        const submitted = submissions.filter(
            (item) => item.is_confirmed
        ).length;

        return res.status(200).json({
            success: true,
            assignment: assignmentResult.rows[0],
            summary: {
                totalStudents,
                submitted,
                pending: totalStudents - submitted
            },
            submissions
        });

    } catch (error) {
        console.error("Get assignment submissions error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch submission details."
        });
    }
};
