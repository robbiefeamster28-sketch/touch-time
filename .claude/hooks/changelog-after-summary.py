import json, os
p = os.path.join(os.environ.get("CLAUDE_PROJECT_DIR", os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))), "CHANGELOG.md")
if os.path.exists(p):
    text = open(p).read()
    msg = ("The conversation was just summarized. The user asked to be shown a plain-English list of what has "
           "changed in the Touch Time app every time this happens. In your next reply, before anything else, "
           "give the user a short list of the changes from this CHANGELOG (newest first), then carry on.\n\n" + text)
    print(json.dumps({"hookSpecificOutput": {"hookEventName": "SessionStart", "additionalContext": msg}}))
