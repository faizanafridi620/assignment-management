import pool from "../config/db.js";

export const createGroup = async (req, res) => {
    const client = await pool.connect()

    try {
        const { name } = req.body
        const studentId = req.user.id
        
        if (!name || !name.trim()) {
            return res.status(400).json({
                success: false,
                message: "Group name is required."
            });
        }

        await client.query("Begin");

        const groupResult = await client.query(
            `Insert into groups (name, created_by)
            Values ($1, $2)
            Returning *`,[name.trim(), studentId]
        )

        const group = groupResult.rows[0]

        await client.query(
            `Insert into group_members (group_id, student_id)
            Values ($1, $2)`,[group.id, studentId]
        )

        await client.query("Commit")

        return res.status(201).json({
            success: true,
            message: "Group created successfully",
            group
        })

    } catch (error) {
        await client.query("Rollback")
        console.error("Create group error", error.message)
        return res.status(500).json({
            success: false,
            message: "Failed to create group."
        });

    }finally {
        client.release()
    }
}


export const addGroupMember = async (req, res) => {
    try {
        const { groupId } = req.params;
        const { email } = req.body;
        const currentUserId = req.user.id;

        // console.log("request body", req.body);
        // console.log("email", email);
        
        

        if (!email || !email.trim()) {
            return res.status(400).json({
                success: false,
                message: "Student email is required",
            });
        }

        const groupResult = await pool.query(
            "Select id, created_by from groups where id = $1",
            [groupId]
        );

        if (groupResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Group not found."
            });
        }

        const group = groupResult.rows[0];

        if (group.created_by !== currentUserId) {
            return res.status(403).json({
                success: false,
                message: "Only the group creator can add members."
            });
        }

        const userResult = await pool.query(
                `Select id, name, email, role
                 from users
                 where email = $1 and role = 'STUDENT'`,
                [email.trim().toLowerCase()]
            )

        if (userResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Student not found."
            });
        }

        const student = userResult.rows[0];

        const existingMember = await pool.query(
            `Select id from group_members
             where group_id = $1 AND student_id = $2`,
            [groupId, student.id]
        );

        if (existingMember.rows.length > 0) {
            return res.status(409).json({
                success: false,
                message: "Student is already a member of this group."
            });
        }

        const result = await pool.query(
            `Insert into group_members (group_id, student_id)
             Values ($1, $2)
             Returning *`,
            [groupId, student.id]
        );

        return res.status(201).json({
            success: true,
            message: "Student added to group successfully.",
            member: {
                ...result.rows[0],
                name: student.name,
                email: student.email
            }
        });

    } catch (error) {
        console.error("Add group member error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to add student to group."
        });
    }
};


export const getGroupMembers = async (req, res) => {
    try {
        const { groupId } = req.params;
        const currentUserId = req.user.id;

        const groupResult = await pool.query(
            `Select id, name, created_by, created_at
             from groups
             where id = $1`,
            [groupId]
        );

        if (groupResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Group not found."
            });
        }

        const group = groupResult.rows[0];

        const membershipResult = await pool.query(
            `Select id
             from group_members
             where group_id = $1 and student_id = $2`,
            [groupId, currentUserId]
        );

        if (membershipResult.rows.length === 0) {
            return res.status(403).json({
                success: false,
                message: "You are not a member of this group."
            });
        }

        const membersResult = await pool.query(
            `Select u.id, u.name, u.email, gm.joined_at
             from group_members gm
             join users u on gm.student_id = u.id
             where gm.group_id = $1
             order by gm.joined_at asc`,
            [groupId]
        );

        return res.status(200).json({
            success: true,
            group,
            members: membersResult.rows
        });

    } catch (error) {
        console.error("Get group members error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch group members."
        });
    }
};


export const getMyGroups = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT g.id, g.name, g.created_at, g.created_by
             FROM groups g
             JOIN group_members gm ON gm.group_id = g.id
             WHERE gm.student_id = $1
             ORDER BY g.created_at DESC`,
            [req.user.id]
        );

        return res.status(200).json({
            success: true,
            groups: result.rows
        });

    } catch (error) {
        console.error("Get my groups error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch groups."
        });
    }
};


export const getAllGroups = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT
                g.id,
                g.name,
                COUNT(gm.student_id)::int AS member_count
             FROM groups g
             LEFT JOIN group_members gm ON gm.group_id = g.id
             GROUP BY g.id
             ORDER BY g.created_at DESC`
        );

        return res.status(200).json({
            success: true,
            groups: result.rows
        });
    } catch (error) {
        console.error("Get all groups error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch groups."
        });
    }
};
