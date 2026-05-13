const { Events } = require("discord.js");
const {
  createLogEmbed,
  formatUser,
  sendLog,
  setUserThumbnail,
} = require("../utils/modLog");
const { trackMemberInvite } = require("../utils/inviteTracker");

module.exports = {
  name: Events.GuildMemberAdd,
  async execute(member, client) {
    const trackedInvite = await trackMemberInvite(member, client).catch((error) => {
      console.error("Invite tracking error:", error);
      return null;
    });

    const embed = setUserThumbnail(createLogEmbed(
      "Member Joined",
      [
        `**User:** ${formatUser(member.user)}`,
        `**Account Created:** <t:${Math.floor(member.user.createdTimestamp / 1000)}:F>`,
        `**Invited By:** ${trackedInvite ? `<@${trackedInvite.inviterId}>` : "Unknown"}`,
        `**Invite Code:** ${trackedInvite?.code || "Unknown"}`,
        `**Member Count:** ${member.guild.memberCount}`,
      ].join("\n")
    ), member.user);

    await sendLog(client, member.guild, embed);
  },
};
