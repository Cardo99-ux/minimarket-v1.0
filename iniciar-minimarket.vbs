Option Explicit

Dim fso, shell, projectDir, batPath
Set fso = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")

projectDir = fso.GetParentFolderName(WScript.ScriptFullName)
batPath = projectDir & "\iniciar-minimarket.bat"

shell.CurrentDirectory = projectDir
shell.Run """" & batPath & """", 0, False
