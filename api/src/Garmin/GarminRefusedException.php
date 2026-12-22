<?php

declare(strict_types=1);

namespace App\Garmin;

/** Garmin refuses the code or the tokens. For a connected sailor, their registration at Garmin is gone. */
final class GarminRefusedException extends \RuntimeException {}
