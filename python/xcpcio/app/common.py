import logging


def setup_logging(level: str = "INFO"):
    """Configure the root logger for the CLI applications."""
    logging.basicConfig(
        level=getattr(logging, level.upper()),
        format="%(asctime)s [%(name)s] %(filename)s:%(lineno)d %(levelname)s: %(message)s",
    )
