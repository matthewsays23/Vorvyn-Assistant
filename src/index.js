// src/index.js
require("dotenv").config();

const {
  Client,
  GatewayIntentBits,
  Partials,
  Collection,
  REST,
  Routes,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} = require("discord.js");
const fs = require("fs");
const path = require("path");
const { MongoClient } = require("mongodb");
const express = require("express");
const cookieParser = require("cookie-parser");


// Optional crash logging
process.on("unhandledRejection", (r) => console.error("UnhandledRejection:", r));
process.on("uncaughtException", (e) => console.error("UncaughtException:", e));

const TOKEN = process.env.DISCORD_TOKEN;
const MONGO_URL = process.env.MONGO_URL;
const DB_NAME = process.env.MONGO_DB || "vorvyn";
const PORT = process.env.PORT || 3000;



if (!TOKEN) {
  console.error("Missing DISCORD_TOKEN");
  process.exit(1);
}

if (!MONGO_URL) {
  console.error("Missing MONGO_URL");
  process.exit(1);
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildInvites,
    GatewayIntentBits.GuildMessageReactions,
    GatewayIntentBits.DirectMessages,
  ],
  partials: [
    Partials.Message,
    Partials.Channel,
    Partials.Reaction,
    Partials.GuildMember,
    Partials.User,
  ],
});


client.commands = new Collection();

const app = express();
app.use(cookieParser());

const ROOT = __dirname;
const COMMANDS_DIR = path.join(ROOT, "commands");
const EVENTS_DIR = path.join(ROOT, "events");

function loadEvents(dir) {
  if (!fs.existsSync(dir)) return;

  const files = fs.readdirSync(dir).filter((f) => f.endsWith(".js"));

  for (const file of files) {
    const ev = require(path.join(dir, file));

    if (!ev?.name || typeof ev.execute !== "function") {
      console.warn(`Skipping event ${file} (missing name/execute)`);
      continue;
    }

    if (ev.once) {
      client.once(ev.name, (...args) => ev.execute(...args, client));
    } else {
      client.on(ev.name, (...args) => ev.execute(...args, client));
    }

    console.log(`Event loaded: ${ev.name}`);
  }
}

function loadCommands(dir) {
  if (!fs.existsSync(dir)) return;

  const entries = fs.readdirSync(dir, { withFileTypes: true });

  for (const entry of entries) {
    if (entry.isDirectory()) {
      const sub = path.join(dir, entry.name);
      const files = fs.readdirSync(sub).filter((f) => f.endsWith(".js"));

      for (const file of files) {
        const cmd = require(path.join(sub, file));

        if (!cmd?.data?.name || typeof cmd.execute !== "function") {
          console.warn(`Skipping command ${entry.name}/${file}`);
          continue;
        }

        client.commands.set(cmd.data.name, cmd);
        console.log(`Command loaded: ${cmd.data.name}`);
      }
    } else if (entry.isFile() && entry.name.endsWith(".js")) {
      const cmd = require(path.join(dir, entry.name));

      if (!cmd?.data?.name || typeof cmd.execute !== "function") {
        console.warn(`Skipping command ${entry.name}`);
        continue;
      }

      client.commands.set(cmd.data.name, cmd);
      console.log(`Command loaded: ${cmd.data.name}`);
    }
  }
}

async function registerGuildCommands() {
  const CLIENT_ID = process.env.DISCORD_CLIENT_ID;
  const GUILD_ID = process.env.GUILD_ID;

  if (!CLIENT_ID || !GUILD_ID) {
    console.error("Missing DISCORD_CLIENT_ID or GUILD_ID for command registration");
    return;
  }

  const rest = new REST({ version: "10" }).setToken(TOKEN);
  const body = [...client.commands.values()].map((c) => c.data.toJSON());

  console.log(`🌊 Registering ${body.length} guild commands to ${GUILD_ID}...`);
  await rest.put(Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID), { body });
  console.log("Guild commands registered.");
}

// --------------------
// Discord events
// --------------------

client.once("ready", async () => {
  console.log(`🐬 Logged in as ${client.user.tag}`);

  try {
    await registerGuildCommands();
  } catch (e) {
    console.error("Command registration failed:", e);
  }

});

client.on("guildMemberAdd", async (member) => {
  const welcomeChannel = member.guild.channels.cache.get(process.env.WELCOME_CHANNEL_ID || "1486359168024838267");
  if (!welcomeChannel) return;

  const COMMUNITY_URL = process.env.VORVYN_LINK_URL;
  const COMMUNITY_LABEL = process.env.VORVYN_LINK_LABEL || "Community";
  const RULES_CHANNEL_ID = process.env.RULES_CHANNEL_ID || "988617112392179773";

  const rulesUrl = `https://discord.com/channels/${member.guild.id}/${RULES_CHANNEL_ID}`;

  const welcomeEmbed = new EmbedBuilder()
    .setColor("#302c34")
    .setTitle("<:vorvyntypo:1492367065040945284>  Welcome to Vorvyn's Community Server!")
    .setImage("https://cdn.discordapp.com/attachments/1485436066419970068/1492320036122136576/vorvynbanner.png?ex=69ea1016&is=69e8be96&hm=7101fe053ba2c580c2e2621baebe3cce63f6dbdef2bac62b7a0d10f05dec5920")
    .setDescription(
      [
        `Greetings, <@${member.id}>, and welcome to **Vorvyn's Community Server!** Our team is committed to creating an organized, welcoming, and memorable experience for every guest who joins us.`,
        ``,
        `-# Please take a moment to review our rules below. We are delighted to have you with us.`
      ].join("\n")
    )
    .setTimestamp();

  const row = new ActionRowBuilder();

  if (COMMUNITY_URL) {
    row.addComponents(
      new ButtonBuilder()
        .setLabel(COMMUNITY_LABEL)
        .setStyle(ButtonStyle.Link)
        .setURL(COMMUNITY_URL)
        .setEmoji("🌊")
    );
  }

  await welcomeChannel.send({
    content: `Welcome, <@${member.id}>!`,
    embeds: [welcomeEmbed],
    components: [row],
  });
});

// --------------------
// Startup
// --------------------

(async () => {
  console.log("⚓ Connecting to Mongo...");
  const mongo = await MongoClient.connect(MONGO_URL);
  const db = mongo.db(DB_NAME);
  client.db = db;

  console.log("Mongo connected. DB:", DB_NAME);
 client.db.collection("giveaways")
  global._vorvynDb = db;
  console.log("🌊 Global _vorvynDb set:", !!global._vorvynDb);

  loadEvents(EVENTS_DIR);
  loadCommands(COMMANDS_DIR);

  app.listen(PORT, () => {
    console.log(`🧭 Backend running on :${PORT}`);
  });

  await client.login(TOKEN);
})().catch((err) => {
  console.error("Startup error:", err);
  process.exit(1);
});
