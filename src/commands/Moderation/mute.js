const {
  SlashCommandBuilder,
  PermissionFlagsBits,
} = require("discord.js");

function parseDurationMinutes(input) {
  const raw = input.trim().toLowerCase();
  const match = raw.match(/^(\d+)\s*(m|min|mins|minute|minutes|h|hr|hrs|hour|hours|d|day|days)?$/);
  if (!match) return null;

  const amount = Number(match[1]);
  const unit = match[2] || "m";
  const multiplier =
    unit.startsWith("h") ? 60 :
    unit.startsWith("d") ? 60 * 24 :
    1;

  return amount * multiplier;
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName("mute")
    .setDescription("Temporarily mute a member")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addUserOption((option) =>
      option
        .setName("user")
        .setDescription("Member to mute")
        .setRequired(true)
    )
    .addStringOption((option) =>
      option
        .setName("duration")
        .setDescription("Duration, like 10m, 2h, or 1d")
        .setRequired(true)
    )
    .addStringOption((option) =>
      option
        .setName("reason")
        .setDescription("Reason for the mute")
        .setRequired(false)
    ),

  async execute(interaction) {
    const target = interaction.options.getMember("user");
    const durationText = interaction.options.getString("duration");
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

    if (target.id === interaction.user.id) {
      return interaction.reply({
        content: "🪸 You cannot mute yourself.",
        ephemeral: true,
      });
    }

    if (!target.moderatable) {
      return interaction.reply({
        content: "🪸 I cannot mute that member. Check role hierarchy and bot permissions.",
        ephemeral: true,
      });
    }

    const minutes = parseDurationMinutes(durationText);
    const maxMinutes = 28 * 24 * 60;

    if (!minutes || minutes < 1 || minutes > maxMinutes) {
      return interaction.reply({
        content: "🪸 Use a mute duration from 1 minute to 28 days, like `10m`, `2h`, or `1d`.",
        ephemeral: true,
      });
    }

    await target.timeout(minutes * 60 * 1000, reason);

    return interaction.reply({
      content: `🌊 Muted ${target.user.tag} for ${minutes} minute(s).`,
      ephemeral: true,
    });
  },
};
