const {
  SlashCommandBuilder,
  PermissionFlagsBits,
} = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("ban")
    .setDescription("Ban a user from the server")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addUserOption((option) =>
      option
        .setName("user")
        .setDescription("User to ban")
        .setRequired(true)
    )
    .addStringOption((option) =>
      option
        .setName("reason")
        .setDescription("Reason for the ban")
        .setRequired(false)
    ),

  async execute(interaction) {
    const user = interaction.options.getUser("user");
    const member = interaction.options.getMember("user");
    const reason =
      interaction.options.getString("reason") ||
      `No reason provided. Moderator: ${interaction.user.tag}`;

    if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
      return interaction.reply({
        content: "🪸 Only administrators can use this command.",
        ephemeral: true,
      });
    }

    if (user.id === interaction.user.id) {
      return interaction.reply({
        content: "🪸 You cannot ban yourself.",
        ephemeral: true,
      });
    }

    if (member && !member.bannable) {
      return interaction.reply({
        content: "🪸 I cannot ban that member. Check role hierarchy and bot permissions.",
        ephemeral: true,
      });
    }

    await interaction.guild.members.ban(user.id, { reason });

    return interaction.reply({
      content: `🌊 Banned ${user.tag}.`,
      ephemeral: true,
    });
  },
};
