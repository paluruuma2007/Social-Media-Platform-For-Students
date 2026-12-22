const $ = id => document.getElementById(id);

const STORAGE_KEY = "campusConnectDemo";
const subjects = [
  "General",
  "Computer Science",
  "Mathematics",
  "Science",
  "Business",
  "Study Help"
];

let selectedGroup = "All";
let openComments = new Set();

let state = {
  profile: {
    name: "Student",
    course: "Computer Science"
  },
  posts: []
};

// Load saved data
try {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));

  if (saved && saved.profile &&
      typeof saved.profile.name === "string" &&
      typeof saved.profile.course === "string" &&
      Array.isArray(saved.posts)) {
    state = saved;
  }
} catch {
  // Start with the default profile if storage cannot be read.
}

// Save data
function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    alert("Browser storage is unavailable. Changes may be lost.");
  }
}

// Create elements
function make(tag, text = "", className = "") {
  const element = document.createElement(tag);
  element.textContent = text;
  element.className = className;
  return element;
}

function button(text, className, handler) {
  const element = make("button", text, className);
  element.type = "button";
  element.addEventListener("click", handler);
  return element;
}

function initial(name) {
  return Array.from(name.trim())[0]?.toUpperCase() || "S";
}

function formatTime(timestamp) {
  return new Date(timestamp).toLocaleString();
}

// Display profile
function renderProfile() {
  const profile = state.profile;

  $("profileName").textContent = profile.name;
  $("profileCourse").textContent = profile.course;
  $("profileAvatar").textContent = initial(profile.name);

  $("studentName").value = profile.name;
  $("studentCourse").value = profile.course;
}

// Update profile
$("profileForm").addEventListener("submit", event => {
  event.preventDefault();

  const name = $("studentName").value.trim();
  const course = $("studentCourse").value.trim();

  if (!name || !course) return;

  state.profile = { name, course };

  save();
  renderProfile();
});

// Subject navigation
function renderGroups() {
  const container = $("groups");
  container.replaceChildren();

  ["All", ...subjects].forEach(group => {
    const className = group === selectedGroup ? "selected" : "";

    container.append(button(group, className, () => {
      selectedGroup = group;
      renderGroups();
      renderPosts();
    }));
  });

  $("feedTitle").textContent =
    selectedGroup === "All" ? "Student Feed" : selectedGroup;
}

$("allPosts").addEventListener("click", () => {
  selectedGroup = "All";
  renderGroups();
  renderPosts();
});

// Publish a post
$("postForm").addEventListener("submit", event => {
  event.preventDefault();

  const text = $("postText").value.trim();
  const group = $("group").value;

  if (!text) return;

  state.posts.unshift({
    id: Date.now() + "-" + Math.random().toString(36).slice(2),
    author: state.profile.name,
    group,
    text,
    liked: false,
    comments: [],
    createdAt: Date.now()
  });

  selectedGroup = "All";
  $("search").value = "";
  $("postForm").reset();

  save();
  renderGroups();
  renderPosts();
});

// Like or unlike
function toggleLike(id) {
  const post = state.posts.find(item => item.id === id);
  if (!post) return;

  post.liked = !post.liked;
  save();
  renderPosts();
}

// Delete a post
function deletePost(id) {
  if (!confirm("Delete this post and its comments?")) return;

  state.posts = state.posts.filter(post => post.id !== id);
  openComments.delete(id);

  save();
  renderPosts();
}

// Show or hide comments
function toggleComments(id) {
  if (openComments.has(id)) {
    openComments.delete(id);
  } else {
    openComments.add(id);
  }

  renderPosts();
}

// Render comments
function createComments(post) {
  const section = make("div", "", "comments");

  post.comments.forEach(comment => {
    section.append(
      make("div", comment.author + ": " + comment.text, "comment")
    );
  });

  const form = make("form", "", "comment-form");
  const input = document.createElement("input");

  input.placeholder = "Write a comment...";
  input.setAttribute("aria-label", "Comment");
  input.required = true;
  input.maxLength = 500;

  const submit = make("button", "Send");
  submit.type = "submit";

  form.append(input, submit);

  form.addEventListener("submit", event => {
    event.preventDefault();

    const text = input.value.trim();
    if (!text) return;

    post.comments.push({
      author: state.profile.name,
      text
    });

    save();
    renderPosts();
  });

  section.append(form);
  return section;
}

// Render a post card
function createPost(post) {
  const card = make("article", "", "post");
  const header = make("div", "", "post-header");

  const avatar = make("div", initial(post.author), "avatar");
  const details = make("div");

  details.append(
    make("strong", post.author),
    make("div", formatTime(post.createdAt), "post-meta")
  );

  header.append(avatar, details);

  const tag = make("span", post.group, "tag");
  const text = make("p", post.text, "post-text");
  const actions = make("div", "", "post-actions");

  const likeBtn = button(
    (post.liked ? "♥ Unlike" : "♡ Like") +
      " (" + (post.liked ? 1 : 0) + ")",
    post.liked ? "liked" : "secondary",
    () => toggleLike(post.id)
  );

  likeBtn.setAttribute("aria-pressed", String(post.liked));

  const commentBtn = button(
    "Comments (" + post.comments.length + ")",
    "secondary",
    () => toggleComments(post.id)
  );

  commentBtn.setAttribute(
    "aria-expanded",
    String(openComments.has(post.id))
  );

  actions.append(
    likeBtn,
    commentBtn,
    button("Delete", "delete", () => deletePost(post.id))
  );

  card.append(header, tag, text, actions);

  if (openComments.has(post.id)) {
    card.append(createComments(post));
  }

  return card;
}

// Render feed with search and group filters
function renderPosts() {
  const query = $("search").value.trim().toLowerCase();

  const visible = state.posts.filter(post => {
    const matchesGroup =
      selectedGroup === "All" || post.group === selectedGroup;

    const searchable =
      post.author + " " + post.text + " " + post.group;

    return matchesGroup &&
      searchable.toLowerCase().includes(query);
  });

  $("postList").replaceChildren(...visible.map(createPost));
  $("empty").hidden = visible.length > 0;
}

$("search").addEventListener("input", renderPosts);

// Initialize
renderProfile();
renderGroups();
renderPosts();