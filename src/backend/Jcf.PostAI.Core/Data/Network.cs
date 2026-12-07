namespace Jcf.PostAI.Core.Data;

/// <summary>Rede social em que o sistema publica.</summary>
public enum Network
{
    Instagram,
    Pinterest,
}

public static class NetworkTexts
{
    /// <summary>Como a rede chama uma publicação, no singular.</summary>
    public static string PostWord(this Network network) => network == Network.Pinterest ? "pin" : "story";

    public static string PostsWord(this Network network) => network == Network.Pinterest ? "pins" : "stories";
}
