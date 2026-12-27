<?php

declare(strict_types=1);

namespace App\Push;

/** Expo doesn't answer, or answers something unexpected. The message never has a token of a phone. */
final class ExpoUnavailableException extends \RuntimeException {}
