const {
  SlashCommandBuilder,
  PermissionFlagsBits,
} = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("unmute")
    .setDescription("Remove a member timeout")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addUserOption((option) =>
      option
        .setName("user")
        .setDescription("Member to unmute")
        .setRequired(true)
    )
    .addStringOption((option) =>
      option
        .setName("reason")
        .setDescription("Reason for the unmute")
        .setRequired(false)
    ),

  async execute(interaction) {
    const target = interaction.options.getMember("user");
    const reason =
      interaction.options.getString("reason") ||
      `No reason provided. Moderator: ${interaction.user.tag}`;

    if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
      return interaction.reply({
        content: "🪸 Only administrators can use this command.",
        ephemeral: true,
      });
    }

    if (!target) {
      return interaction.reply({
        content: "🪸 I could not find that member in this server.",
        ephemeral: true,
      });
    }

    if (!target.moderatable) {
      return interaction.reply({
        content: "🪸 I cannot unmute that member. Check role hierarchy and bot permissions.",
        ephemeral: true,
      });
    }

    await target.timeout(null, reason);

    return interaction.reply({
      content: `🌊 Unmuted ${target.user.tag}.`,
      ephemeral: true,
    });
  },
};
